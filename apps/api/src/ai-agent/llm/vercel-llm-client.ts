import { createOpenAI } from '@ai-sdk/openai';
import { streamText, jsonSchema, type JSONValue, type ModelMessage, type Tool } from 'ai';
import type { ChatMessage, ChatOptions, LlmChatResult, LlmClient, LlmToolDefinition } from './llm-client.js';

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
    this.model = config.endpoint === 'chat' ? provider.chat(config.model) : provider.responses(config.model);
  }

  async chat(messages: ChatMessage[], tools: Record<string, LlmToolDefinition>, options: ChatOptions = {}): Promise<LlmChatResult> {
    const instructions = messages
      .filter((message) => message.role === 'system')
      .map((message) => String(message.content))
      .join('\n');
    const result = streamText({
      model: this.model,
      abortSignal: options.signal,
      onError: () => {},
      ...(instructions ? { instructions } : {}),
      messages: messages.filter((message) => message.role !== 'system').map(toModelMessage) as ModelMessage[],
      tools: Object.fromEntries(
        Object.entries(tools).map(([name, definition]) => [
          name,
          {
            description: definition.description,
            strict: false,
            inputSchema: jsonSchema(definition.parameters),
          } satisfies Tool,
        ]),
      ),
      maxRetries: 0,
      stopWhen: () => false,
    });

    for await (const part of result.fullStream) {
      if (part.type === 'error') throw part.error;
      if (part.type === 'text-delta') options.onDelta?.(part.text);
    }
    options.signal?.throwIfAborted();
    return {
      text: (await result.text) || undefined,
      toolCalls: (await result.toolCalls).map((call) => ({
        id: call.toolCallId,
        name: call.toolName,
        input: call.input,
      })),
      assistantMessage: {
        role: 'assistant',
        content: await result.content,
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
