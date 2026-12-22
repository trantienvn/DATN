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

export type AgentStreamEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'tool_start'; tool: string }
  | { type: 'tool_end'; tool: string; status: 'SUCCESS' | 'ERROR' | 'DENIED' }
  | { type: 'confirmation_required'; kind: 'exam' | 'assignment'; id: string; summary: Record<string, unknown> };

export interface AgentRunOptions {
  userId: string;
  prompt: string;
  history?: ChatMessage[];
  contextSnapshot?: string;
  signal?: AbortSignal;
  onEvent?: (event: AgentStreamEvent) => void;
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

  async run({ userId, prompt, history = [], contextSnapshot, signal, onEvent }: AgentRunOptions): Promise<AgentRunResult> {
    const systemContent = contextSnapshot
      ? `${AGENT_SYSTEM_PROMPT}\n\nNgữ cảnh hiện tại của giảng viên (không chứa dữ liệu sinh viên):\n${contextSnapshot}`
      : AGENT_SYSTEM_PROMPT;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemContent },
      ...history,
      { role: 'user', content: prompt },
    ];
    let rounds = 0;
    let validationFailures = 0;
    let text = '';
    const emitText = (delta: string) => {
      text += delta;
      onEvent?.({ type: 'text_delta', delta });
    };

    while (rounds < MAX_TOOL_ROUNDS) {
      if (signal?.aborted) {
        throw new Error('Request aborted');
      }

      const previousLength = text.length;
      const response = await this.llm.chat(messages, this.toolDefinitions, { signal, onDelta: emitText });
      if (signal?.aborted) {
        throw new Error('Request aborted');
      }

      if (response.assistantMessage) messages.push(response.assistantMessage);
      if (!response.toolCalls?.length) {
        if (text.length === previousLength) emitText(response.text ?? 'Tôi chưa có câu trả lời.');
        return { text, logs: this.logger.entries(), rounds };
      }

      rounds += 1;
      for (const call of response.toolCalls) {
        if (signal?.aborted) {
          throw new Error('Request aborted');
        }

        onEvent?.({ type: 'tool_start', tool: call.name });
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
            result = await tool.execute({ userId }, validated.value);
          }
        }

        // Lưu ngay sau từng tool: lỗi LLM hoặc ngắt kết nối ở vòng sau không làm mất log.
        await this.logger.log({
          toolName: call.name,
          arguments: call.input,
          result: result.data ?? result.error,
          status: result.status,
          durationMs: Date.now() - startedAt,
        });

        onEvent?.({ type: 'tool_end', tool: call.name, status: result.status });

        if (result.status === 'SUCCESS' && result.data && typeof result.data === 'object') {
          const data = result.data as Record<string, unknown>;
          if (call.name === 'create_exam' && typeof data.examId === 'string') {
            onEvent?.({ type: 'confirmation_required', kind: 'exam', id: data.examId, summary: data });
          } else if (call.name === 'assign_exam' && typeof data.assignmentId === 'string') {
            onEvent?.({ type: 'confirmation_required', kind: 'assignment', id: data.assignmentId, summary: data });
          }
        }

        messages.push({
          role: 'tool',
          content: { toolCallId: call.id, toolName: call.name, result },
        });

        // Cho sửa tối đa MAX_VALIDATION_RETRIES lần, dừng ở lần sai tiếp theo.
        if (validationFailures > MAX_VALIDATION_RETRIES) {
          const limitMsg = 'Không thể tiếp tục vì tham số tool vẫn không hợp lệ sau 2 lần sửa. Vui lòng kiểm tra lại yêu cầu.';
          emitText(limitMsg);
          return {
            text,
            logs: this.logger.entries(),
            rounds,
          };
        }
      }
    }

    const maxRoundsMsg = 'Đã vượt giới hạn 6 vòng gọi công cụ cho một lượt xử lý. Vui lòng chia nhỏ yêu cầu.';
    emitText(maxRoundsMsg);
    return {
      text,
      logs: this.logger.entries(),
      rounds,
    };
  }
}
