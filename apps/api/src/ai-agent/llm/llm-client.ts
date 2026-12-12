export interface ChatOptions {
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: unknown;
}

export interface LlmToolDefinition {
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmToolCall {
  id: string;
  name: string;
  input: unknown;
}

export interface LlmChatResult {
  text?: string;
  toolCalls?: LlmToolCall[];
  assistantMessage?: ChatMessage;
}

export interface LlmClient {
  chat(messages: ChatMessage[], tools: Record<string, LlmToolDefinition>, options?: ChatOptions): Promise<LlmChatResult>;
}
