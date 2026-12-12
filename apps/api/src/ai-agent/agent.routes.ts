import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { authenticate, requireRole } from '../middlewares/index.js';
import { AgentLoop } from './agent/agent-loop.js';
import { buildTeacherContextSnapshot } from './context-snapshot.js';
import { VercelLlmClient } from './llm/vercel-llm-client.js';
import { AGENT_TOOL_DEFINITIONS } from './llm/tool-definitions.js';
import { InMemoryToolCallLogger } from './logs/tool-call-logger.js';
import {
  RealAssignmentToolService,
  RealClassroomAccessService,
  RealDocumentReaderService,
  RealExamToolService,
  RealQuestionBankService,
  RealQuestionWriterService,
  RealResultsService,
} from './real-services.js';
import { createAgentTools } from './tools/agent-tools.js';

const CreateSessionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

const SendMessageSchema = z.union([
  z.object({
    content: z.string().trim().min(1).max(4000),
  }),
  z.object({
    event: z.object({
      type: z.enum(['exam_confirmed', 'assignment_confirmed']),
      id: z.string().uuid(),
    }),
  }),
]);

const activeSessions = new Set<string>();
const teacherMessageTimestamps = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = env.AGENT_RATE_LIMIT_PER_MINUTE;

function checkRateLimit(userId: string): void {
  const now = Date.now();
  const recent = (teacherMessageTimestamps.get(userId) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    throw new AppError('TOO_MANY_REQUESTS', `Bạn đã gửi quá ${RATE_LIMIT_MAX} tin nhắn mỗi phút. Vui lòng thử lại sau.`);
  }
  recent.push(now);
  teacherMessageTimestamps.set(userId, recent);
}

function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function truncateJson(value: unknown, maxChars = 2000): unknown {
  if (value === undefined || value === null) return null;
  const serialized = JSON.stringify(value);
  if (serialized.length <= maxChars) return value;
  return { truncated: true, preview: serialized.slice(0, maxChars) };
}

function writeSse(res: import('express').Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export const agentRouter = Router();

agentRouter.use(authenticate);

agentRouter.post('/sessions', requireRole('TEACHER'), async (req, res, next) => {
  try {
    const parsed = CreateSessionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError('BAD_REQUEST', parsed.error.issues.map((i) => i.message).join('; '), 400);
    }
    const session = await prisma.agentSession.create({
      data: {
        userId: req.user!.id,
        title: parsed.data.title ?? 'Phiên trò chuyện mới',
      },
    });
    res.status(201).json({ data: session });
  } catch (err) {
    next(err);
  }
});

agentRouter.get('/sessions', requireRole('TEACHER'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const [items, total] = await Promise.all([
      prisma.agentSession.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.agentSession.count({ where: { userId: req.user!.id } }),
    ]);
    res.json({ data: items, meta: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});

agentRouter.get('/sessions/:id/messages', requireRole('TEACHER'), async (req, res, next) => {
  try {
    const sessionId = String(req.params.id);
    const session = await prisma.agentSession.findFirst({
      where: { id: sessionId, userId: req.user!.id },
    });
    if (!session) {
      throw new AppError('NOT_FOUND', 'Không tìm thấy phiên trò chuyện.', 404);
    }
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const [items, total] = await Promise.all([
      prisma.agentMessage.findMany({
        where: { sessionId: session.id },
        orderBy: { createdAt: 'asc' },
        skip,
        take: limit,
      }),
      prisma.agentMessage.count({ where: { sessionId: session.id } }),
    ]);
    res.json({ data: items, meta: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});

agentRouter.post('/sessions/:id/messages', requireRole('TEACHER'), async (req, res, next) => {
  try {
    const teacherId = req.user!.id;
    const sessionId = String(req.params.id);
    const session = await prisma.agentSession.findFirst({
      where: { id: sessionId, userId: teacherId },
    });
    if (!session) {
      throw new AppError('NOT_FOUND', 'Không tìm thấy phiên trò chuyện.', 404);
    }

    if (activeSessions.has(session.id)) {
      throw new AppError('CONFLICT', 'Phiên trò chuyện đang xử lý yêu cầu trước đó.', 409);
    }

    checkRateLimit(teacherId);

    const parsed = SendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('BAD_REQUEST', parsed.error.issues.map((i) => i.message).join('; '), 400);
    }

    let userPrompt: string;
    if ('event' in parsed.data) {
      const { type, id } = parsed.data.event;
      if (type === 'exam_confirmed') {
        const exam = await prisma.exam.findFirst({
          where: { id, classroom: { teacherId } },
          select: { id: true, title: true, status: true },
        });
        if (!exam || exam.status !== 'CONFIRMED') {
          throw new AppError('CONFLICT', 'Đề thi chưa được xác nhận hoặc không hợp lệ.', 409);
        }
        userPrompt = `Hệ thống: đề "${exam.title}" đã được xác nhận (examId: ${exam.id}).`;
      } else {
        const assignment = await prisma.assignment.findFirst({
          where: { id, classroom: { teacherId } },
          select: { id: true, status: true, exam: { select: { title: true } } },
        });
        if (!assignment || assignment.status !== 'ACTIVE') {
          throw new AppError('CONFLICT', 'Bài giao chưa được kích hoạt hoặc không hợp lệ.', 409);
        }
        userPrompt = `Hệ thống: bài giao cho đề "${assignment.exam.title}" đã được xác nhận (assignmentId: ${assignment.id}).`;
      }
    } else {
      userPrompt = parsed.data.content;
    }

    activeSessions.add(session.id);
    const abortController = new AbortController();
    res.once('close', () => {
      activeSessions.delete(session.id);
      abortController.abort();
    });

    await prisma.agentMessage.create({
      data: {
        sessionId: session.id,
        role: 'USER',
        content: userPrompt,
      },
    });

    const recentMessages = await prisma.agentMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const history = recentMessages
      .reverse()
      .slice(0, -1)
      .map((m: { role: string; content: string }) => ({
        role: m.role === 'ASSISTANT' ? ('assistant' as const) : ('user' as const),
        content: m.role === 'TOOL' ? `[Ghi chú công cụ] ${m.content}` : m.content,
      }));

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const llm = new VercelLlmClient({
        provider: env.LLM_PROVIDER,
        model: env.LLM_MODEL,
        apiKey: env.LLM_API_KEY ?? '',
        baseUrl: env.LLM_BASE_URL,
        endpoint: env.LLM_ENDPOINT,
      });
      const logger = new InMemoryToolCallLogger();
      const tools = createAgentTools(
        new RealClassroomAccessService(),
        new RealQuestionBankService(),
        new RealResultsService(teacherId),
        {
          documentReader: new RealDocumentReaderService(),
          questionWriter: new RealQuestionWriterService(),
          examTool: new RealExamToolService(),
          assignmentTool: new RealAssignmentToolService(),
          llm,
        },
      );
      const contextSnapshot = await buildTeacherContextSnapshot(teacherId);
      const agent = new AgentLoop(llm, tools, logger, AGENT_TOOL_DEFINITIONS);

      const result = await agent.run({
        userId: teacherId,
        prompt: userPrompt,
        history,
        contextSnapshot,
        signal: abortController.signal,
        onEvent: (ev) => {
          if (ev.type === 'text_delta') {
            writeSse(res, 'text_delta', { delta: ev.delta });
          } else if (ev.type === 'tool_start') {
            writeSse(res, 'tool_start', { tool: ev.tool });
          } else if (ev.type === 'tool_end') {
            writeSse(res, 'tool_end', { tool: ev.tool, status: ev.status });
          } else if (ev.type === 'confirmation_required') {
            writeSse(res, 'confirmation_required', {
              kind: ev.kind,
              id: ev.id,
              summary: ev.summary,
            });
          }
        },
      });

      for (const log of result.logs) {
        await prisma.toolCallLog.create({
          data: {
            sessionId: session.id,
            userId: teacherId,
            toolName: log.toolName,
            params: (log.arguments ?? {}) as object,
            result: truncateJson(log.result) as object,
            status: log.status,
            durationMs: log.durationMs,
          },
        });
        await prisma.agentMessage.create({
          data: {
            sessionId: session.id,
            role: 'TOOL',
            content: JSON.stringify({
              tool: log.toolName,
              status: log.status,
              summary: truncateJson(log.result, 500),
            }),
          },
        });
      }

      if (!abortController.signal.aborted) {
        await prisma.agentMessage.create({
          data: {
            sessionId: session.id,
            role: 'ASSISTANT',
            content: result.text,
          },
        });
        writeSse(res, 'done', {});
      }
    } catch (err) {
      if (!abortController.signal.aborted) {
        if (env.NODE_ENV === 'production') {
          const status = err instanceof Error && 'statusCode' in err ? err.statusCode : 'unknown';
          console.error('Agent failed', { status, type: err instanceof Error ? err.name : 'unknown' });
        }
        const message = env.NODE_ENV !== 'production' && err instanceof Error ? err.message : 'Lỗi xử lý AI Agent. Kiểm tra cấu hình LLM.';
        writeSse(res, 'error', { code: 'AGENT_ERROR', message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  } catch (err) {
    next(err);
  }
});

agentRouter.get('/tool-logs', requireRole('TEACHER', 'ADMIN'), async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const query = req.query as Record<string, string | undefined>;
    const where: Record<string, unknown> = {};
    if (req.user!.role === 'TEACHER') {
      where.userId = req.user!.id;
    }
    if (query.toolName) {
      where.toolName = query.toolName;
    }
    if (query.status && ['SUCCESS', 'ERROR', 'DENIED'].includes(query.status)) {
      where.status = query.status;
    }
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const [items, total] = await Promise.all([
      prisma.toolCallLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.toolCallLog.count({ where }),
    ]);

    res.json({ data: items, meta: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});
