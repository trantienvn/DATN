import { AGENT_SYSTEM_PROMPT } from '../prompts/system-prompt.js';
import {
  MAX_TOOL_ROUNDS,
  MAX_VALIDATION_RETRIES,
  isAllowedToolName,
  validateToolInput,
} from '../guardrails/guardrails.js';
import type { ToolCallLog, ToolCallLogger } from '../logs/tool-call-logger.js';
import type { ChatMessage, LlmClient, LlmToolDefinition } from '../llm/llm-client.js';
import type { AgentTool } from '../tools/tool-types.js';

export interface AgentRunOptions {
  userId: string;
  prompt: string;
  signal?: AbortSignal;
  onText?: (text: string) => void;
  onTool?: (call: { toolName: string; arguments: unknown; result?: unknown; status: 'SUCCESS' | 'ERROR' | 'DENIED'; durationMs: number }) => Promise<void> | void;
}

export interface AgentRunResult {
  text: string;
  logs: ToolCallLog[];
  rounds: number;
}

export class AgentLoop {
  constructor(
    private readonly llm: LlmClient,
    private readonly tools: Record<string, AgentTool>,
    private readonly logger: ToolCallLogger,
    private readonly toolDefinitions: Record<string, LlmToolDefinition>,
  ) {}

  async run({ userId, prompt, signal, onText, onTool }: AgentRunOptions): Promise<AgentRunResult> {
    const messages: ChatMessage[] = [
      { role: 'system', content: AGENT_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ];
    let rounds = 0;
    let validationFailures = 0;

    while (rounds < MAX_TOOL_ROUNDS) {
      if (signal?.aborted) return { text: '', logs: this.logger.entries(), rounds };
      const response = await this.llm.chat(messages, this.toolDefinitions, signal);
      if (response.assistantMessage) messages.push(response.assistantMessage);
      if (!response.toolCalls?.length) {
        const text = response.text ?? 'Tôi chưa có câu trả lời.';
        onText?.(text);
        return { text, logs: this.logger.entries(), rounds };
      }

      rounds += 1;
      for (const call of response.toolCalls) {
        console.log(`[agent tool start] ${call.name}`, call.input);
        const startedAt = Date.now();
        let result: { status: 'SUCCESS' | 'ERROR' | 'DENIED'; data?: unknown; error?: string };

        const tool = this.tools[call.name];
        if (!isAllowedToolName(call.name) || !tool) {
          result = { status: 'DENIED', error: `Tool không được phép: ${call.name}` };
        } else {
          const validated = validateToolInput(tool.inputSchema, call.input);
          if (!validated.ok) {
            validationFailures += 1;
            result = { status: 'ERROR', error: validated.error };
          } else {
            validationFailures = 0;
            result = await tool.execute({ userId, signal }, validated.value);
          }
        }

        await onTool?.({ toolName: call.name, arguments: call.input, result: result.data ?? result.error, status: result.status, durationMs: Date.now() - startedAt });
        this.logger.log({
          toolName: call.name,
          arguments: call.input,
          result: result.data ?? result.error,
          status: result.status,
          durationMs: Date.now() - startedAt,
        });
        messages.push({
          role: 'tool',
          content: { toolCallId: call.id, toolName: call.name, result },
        });

        if (validationFailures >= MAX_VALIDATION_RETRIES) {
          return {
            text: 'Không thể tiếp tục vì tham số tool vẫn không hợp lệ sau 2 lần thử. Vui lòng kiểm tra lại yêu cầu.',
            logs: this.logger.entries(),
            rounds,
          };
        }
      }

      if (rounds >= MAX_TOOL_ROUNDS) {
        return {
          text: 'Đã dừng vì lượt xử lý tool vượt giới hạn 6 vòng.',
          logs: this.logger.entries(),
          rounds,
        };
      }
    }

    return {
      text: `Đã dừng vì lượt xử lý tool vượt giới hạn ${MAX_TOOL_ROUNDS} vòng.`,
      logs: this.logger.entries(),
      rounds,
    };
  }
}
