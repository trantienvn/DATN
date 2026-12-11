import type { MessageRole, Prisma, ToolCallStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

export class AgentRepository {
  createSession(userId: string, title?: string) {
    return prisma.agentSession.create({ data: { userId, title } });
  }

  listSessions(userId: string, skip: number, take: number) {
    return prisma.$transaction([
      prisma.agentSession.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.agentSession.count({ where: { userId } }),
    ]);
  }

  findOwnedSession(id: string, userId: string) {
    return prisma.agentSession.findFirst({ where: { id, userId } });
  }

  createMessage(sessionId: string, role: MessageRole, content: string) {
    return prisma.agentMessage.create({ data: { sessionId, role, content } });
  }

  listMessages(sessionId: string, skip: number, take: number) {
    return prisma.$transaction([
      prisma.agentMessage.findMany({ where: { sessionId }, orderBy: { createdAt: 'asc' }, skip, take }),
      prisma.agentMessage.count({ where: { sessionId } }),
    ]);
  }

  recentMessages(sessionId: string, take: number) {
    return prisma.agentMessage.findMany({ where: { sessionId }, orderBy: { createdAt: 'desc' }, take });
  }

  createToolLog(data: {
    sessionId: string;
    userId: string;
    toolName: string;
    params: Prisma.InputJsonValue;
    result?: Prisma.InputJsonValue;
    status: ToolCallStatus;
    durationMs: number;
  }) {
    return prisma.toolCallLog.create({ data });
  }

  listToolLogs(where: Prisma.ToolCallLogWhereInput, skip: number, take: number) {
    return prisma.$transaction([
      prisma.toolCallLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.toolCallLog.count({ where }),
    ]);
  }
}

export const agentRepository = new AgentRepository();
