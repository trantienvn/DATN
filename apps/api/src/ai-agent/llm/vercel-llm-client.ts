import { createOpenAI } from '@ai-sdk/openai';
import { generateText, jsonSchema, type JSONValue, type ModelMessage, type Tool } from 'ai';
import type { ChatMessage, LlmChatResult, LlmClient, LlmToolDefinition } from './llm-client.js';

export interface VercelLlmConfig {
  provider: string;
  model: string;
  apiKey: string;
  baseUrl?: string;
  endpoint?: 'chat' | 'responses';
}

export class VercelLlmClient implements LlmClient {
  private readonly model;

  constructor(config: VercelLlmConfig) {
    if (config.provider !== 'openai') {
      throw new Error(`Unsupported LLM_PROVIDER: ${config.provider}. Prototype supports openai.`);
    }
    const provider = createOpenAI({ apiKey: config.apiKey, baseURL: config.baseUrl });
    this.model = (config.endpoint === 'chat' ? provider.chat : provider.responses)(config.model);
  }

  async chat(messages: ChatMessage[], tools: Record<string, LlmToolDefinition>, signal?: AbortSignal): Promise<LlmChatResult> {
    const instructions = messages
      .filter((message) => message.role === 'system')
      .map((message) => String(message.content))
      .join('\n');
    const result = await generateText({
      model: this.model,
      ...(instructions ? { instructions } : {}),
      messages: messages.filter((message) => message.role !== 'system').map(toModelMessage) as ModelMessage[],
      tools: Object.fromEntries(
        Object.entries(tools).map(([name, definition]) => [
          name,
          {
            description: definition.description,
            inputSchema: jsonSchema(definition.parameters),
          } satisfies Tool,
        ]),
      ),
      maxRetries: 0,
      stopWhen: () => false,
      abortSignal: signal,
    });

    return {
      text: result.text || undefined,
      toolCalls: result.toolCalls.map((call) => ({
        id: call.toolCallId,
        name: call.toolName,
        input: call.input,
      })),
      assistantMessage: {
        role: 'assistant',
        content: result.content,
      },
    };
  }
}

function toModelMessage(message: ChatMessage): ModelMessage {
  if (message.role !== 'tool') {
    return { role: message.role, content: message.content as never } as ModelMessage;
  }

  const content = message.content as {
    toolCallId: string;
    toolName: string;
    result: unknown;
  };
  return {
    role: 'tool',
    content: [{
      type: 'tool-result',
      toolCallId: content.toolCallId,
      toolName: content.toolName,
      output: { type: 'json', value: content.result as JSONValue },
    }],
  };
}
