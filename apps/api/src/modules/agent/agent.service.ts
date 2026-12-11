import type { Prisma, Role } from '@prisma/client';
import { AGENT_CONTEXT_MESSAGE_WINDOW, AGENT_MESSAGE_RATE_LIMIT_PER_MINUTE, AGENT_RESULT_LOG_TRUNCATE_LENGTH } from '../../config/agent.js';
import { AppError } from '../../lib/errors.js';
import { AgentLoop } from '../../ai-agent/agent/agent-loop.js';
import { renderContextSnapshot } from '../../ai-agent/memory/context-snapshot.js';
import { AGENT_TOOL_DEFINITIONS } from '../../ai-agent/llm/tool-definitions.js';
import { VercelLlmClient } from '../../ai-agent/llm/vercel-llm-client.js';
import {
  RealAssignmentWriteService,
  RealClassroomAccessService,
  RealContextSnapshotService,
  RealDocumentTextService,
  RealExamWriteService,
  RealQuestionBankService,
  RealQuestionWriteService,
  RealResultsService,
} from '../../ai-agent/real-services.js';
import { createAgentTools } from '../../ai-agent/tools/agent-tools.js';
import { env } from '../../config/env.js';
import { assignmentsRepository } from '../assignments/assignments.repository.js';
import { examsRepository } from '../exams/exams.repository.js';
import { agentRepository } from './agent.repository.js';
import type { SendMessageInput, ToolLogQuery } from './agent.validation.js';

const runningTurns = new Set<string>();
const messageHits = new Map<string, number[]>();

export type AgentEvent =
  | { event: 'text_delta'; data: { text: string } }
  | { event: 'tool_start'; data: { tool: string } }
  | { event: 'tool_end'; data: { tool: string; status: string } }
  | { event: 'confirmation_required'; data: { kind: 'exam' | 'assignment'; id: string; summary: string } }
  | { event: 'error'; data: { code: string; message: string } }
  | { event: 'done'; data: { ok: true } };

export class AgentService {
  async createSession(userId: string, title?: string) {
    return agentRepository.createSession(userId, title);
  }

  async listSessions(userId: string, page: number, limit: number) {
    const [data, total] = await agentRepository.listSessions(userId, (page - 1) * limit, limit);
    return { data, pagination: paginate(page, limit, total) };
  }

  async listMessages(userId: string, sessionId: string, page: number, limit: number) {
    await this.requireOwnedSession(sessionId, userId);
    const [data, total] = await agentRepository.listMessages(sessionId, (page - 1) * limit, limit);
    return { data, pagination: paginate(page, limit, total) };
  }

  async sendMessage(userId: string, sessionId: string, input: SendMessageInput, signal: AbortSignal, emit: (event: AgentEvent) => void) {
    await this.requireOwnedSession(sessionId, userId);
    this.assertRateLimit(userId);
    if (runningTurns.has(sessionId)) throw new AppError('CONFLICT', 'Session already has a running turn');
    runningTurns.add(sessionId);
    try {
      const content = 'content' in input ? input.content : await this.confirmedEventMessage(userId, input.event);
      await agentRepository.createMessage(sessionId, 'USER', content);
      const history = (await agentRepository.recentMessages(sessionId, AGENT_CONTEXT_MESSAGE_WINDOW)).reverse();
      const snapshot = await new RealContextSnapshotService().build(userId);
      const prompt = [renderContextSnapshot(snapshot), ...history.map(renderStoredMessage)].join('\n\n');
      const llm = createRealLlm();
      const loop = new AgentLoop(llm, createAgentTools(new RealClassroomAccessService(), new RealQuestionBankService(), new RealResultsService(), {
        llm,
        documents: new RealDocumentTextService(),
        questionWriter: new RealQuestionWriteService(),
        exams: new RealExamWriteService(),
        assignments: new RealAssignmentWriteService(),
      }), { log: () => undefined, entries: () => [] }, AGENT_TOOL_DEFINITIONS);

      let assistantText = '';
      const result = await loop.run({ userId, prompt, signal, onText: (text) => { assistantText += text; emit({ event: 'text_delta', data: { text } }); }, onTool: async (call) => {
        emit({ event: 'tool_start', data: { tool: call.toolName } });
        emit({ event: 'tool_end', data: { tool: call.toolName, status: call.status } });
        await agentRepository.createMessage(sessionId, 'TOOL', JSON.stringify({ tool: call.toolName, status: call.status, summary: summarizeToolResult(call.result) }));
        await agentRepository.createToolLog({ sessionId, userId, toolName: call.toolName, params: call.arguments as Prisma.InputJsonValue, result: truncateResult(call.result) as Prisma.InputJsonValue, status: call.status, durationMs: call.durationMs });
        const confirmation = confirmationFrom(call.toolName, call.result);
        if (confirmation) emit({ event: 'confirmation_required', data: confirmation });
      } });
      if (!signal.aborted && result.text) {
        if (!assistantText) emit({ event: 'text_delta', data: { text: result.text } });
        await agentRepository.createMessage(sessionId, 'ASSISTANT', result.text);
      }
      emit({ event: 'done', data: { ok: true } });
    } catch (error) {
      emit({ event: 'error', data: { code: error instanceof AppError ? error.code : 'INTERNAL_ERROR', message: error instanceof Error ? error.message : 'Agent failed' } });
    } finally {
      runningTurns.delete(sessionId);
    }
  }

  async listToolLogs(userId: string, role: Role, query: ToolLogQuery) {
    const where: Prisma.ToolCallLogWhereInput = {
      ...(role === 'ADMIN' ? {} : { userId }),
      ...(query.toolName ? { toolName: query.toolName } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to ? { createdAt: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } } : {}),
    };
    const [data, total] = await agentRepository.listToolLogs(where, (query.page - 1) * query.limit, query.limit);
    return { data, pagination: paginate(query.page, query.limit, total) };
  }

  private async confirmedEventMessage(userId: string, event: { type: 'exam_confirmed' | 'assignment_confirmed'; id: string }) {
    if (event.type === 'exam_confirmed') {
      const exam = await examsRepository.findById(event.id);
      if (!exam || exam.createdById !== userId) throw new AppError('NOT_FOUND', 'Exam not found');
      if (exam.status !== 'CONFIRMED') throw new AppError('CONFLICT', 'Exam is not confirmed');
      return `Hệ thống: đề ${exam.title} đã được xác nhận (examId ${exam.id})`;
    }
    const assignment = await assignmentsRepository.findById(event.id);
    if (!assignment || assignment.classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Assignment not found');
    if (assignment.status !== 'ACTIVE') throw new AppError('CONFLICT', 'Assignment is not active');
    return `Hệ thống: bản giao đề ${assignment.exam.title} đã được xác nhận (assignmentId ${assignment.id})`;
  }

  private async requireOwnedSession(sessionId: string, userId: string) {
    const session = await agentRepository.findOwnedSession(sessionId, userId);
    if (!session) throw new AppError('NOT_FOUND', 'Session not found');
    return session;
  }

  private assertRateLimit(userId: string) {
    const now = Date.now();
    const hits = (messageHits.get(userId) ?? []).filter((time) => time > now - 60_000);
    if (hits.length >= AGENT_MESSAGE_RATE_LIMIT_PER_MINUTE) throw new AppError('CONFLICT', 'Agent message rate limit exceeded');
    hits.push(now);
    messageHits.set(userId, hits);
  }
}

function createRealLlm() {
  if (!env.LLM_API_KEY) throw new AppError('INTERNAL_ERROR', 'LLM_API_KEY is required');
  return new VercelLlmClient({ provider: env.LLM_PROVIDER, model: env.LLM_MODEL, apiKey: env.LLM_API_KEY, baseUrl: env.LLM_BASE_URL, endpoint: env.LLM_ENDPOINT });
}

function renderStoredMessage(message: { role: string; content: string }) {
  return `${message.role}: ${message.content}`;
}

function summarizeToolResult(result: unknown) {
  const data = result && typeof result === 'object' ? result as Record<string, unknown> : {};
  return { examId: data.examId, assignmentId: data.assignmentId, created: Array.isArray(data.created) ? data.created.length : undefined };
}

function truncateResult(result: unknown) {
  const text = JSON.stringify(result ?? null);
  return text.length <= AGENT_RESULT_LOG_TRUNCATE_LENGTH ? result ?? null : { truncated: text.slice(0, AGENT_RESULT_LOG_TRUNCATE_LENGTH) };
}

function confirmationFrom(toolName: string, result: unknown) {
  if (!result || typeof result !== 'object') return undefined;
  const data = result as Record<string, unknown>;
  if (toolName === 'create_exam' && typeof data.examId === 'string') return { kind: 'exam' as const, id: data.examId, summary: 'Đề đã tạo và đang chờ xác nhận.' };
  if (toolName === 'assign_exam' && typeof data.assignmentId === 'string') return { kind: 'assignment' as const, id: data.assignmentId, summary: 'Bản giao đã tạo và đang chờ xác nhận.' };
  return undefined;
}

function paginate(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) || 1 };
}

export const agentService = new AgentService();
