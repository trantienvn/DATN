import type { ChatMessage, LlmChatResult, LlmClient, LlmToolCall, LlmToolDefinition } from './llm-client.js';

export type ScriptedResponse = LlmChatResult | ((messages: ChatMessage[]) => LlmChatResult);

export class FakeLlmClient implements LlmClient {
  readonly calls: ChatMessage[][] = [];
  private cursor = 0;

  constructor(private readonly script: ScriptedResponse[]) {}

  async chat(messages: ChatMessage[], _tools: Record<string, LlmToolDefinition>, _signal?: AbortSignal): Promise<LlmChatResult> {
    this.calls.push([...messages]);
    const response = this.script[Math.min(this.cursor++, this.script.length - 1)];
    if (!response) return { text: 'Không có phản hồi.' };
    return typeof response === 'function' ? response(messages) : response;
  }

  static toolCall(name: string, input: unknown, id = 'fake-call-1'): LlmToolCall {
    return { id, name, input };
  }
}
