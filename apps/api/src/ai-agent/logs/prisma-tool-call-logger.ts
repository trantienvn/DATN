import { prisma } from '../../lib/prisma.js';
import { InMemoryToolCallLogger, type ToolCallLog } from './tool-call-logger.js';

/** Ghi ToolCallLog và ghi chú TOOL của phiên ngay sau mỗi lần gọi tool. */
export class PrismaToolCallLogger extends InMemoryToolCallLogger {
  constructor(
    private readonly sessionId: string,
    private readonly userId: string,
  ) {
    super();
  }

  override async log(entry: ToolCallLog): Promise<void> {
    super.log(entry);
    await prisma.$transaction([
      prisma.toolCallLog.create({
        data: {
          sessionId: this.sessionId,
          userId: this.userId,
          toolName: entry.toolName,
          params: (entry.arguments ?? {}) as object,
          result: truncateJson(entry.result) as object,
          status: entry.status,
          durationMs: entry.durationMs,
        },
      }),
      prisma.agentMessage.create({
        data: {
          sessionId: this.sessionId,
          role: 'TOOL',
          content: JSON.stringify({
            tool: entry.toolName,
            status: entry.status,
            summary: truncateJson(entry.result, 500),
          }),
        },
      }),
    ]);
  }
}

function truncateJson(value: unknown, maxChars = 2000): unknown {
  if (value === undefined || value === null) return null;
  const serialized = JSON.stringify(value);
  if (serialized.length <= maxChars) return value;
  return { truncated: true, preview: serialized.slice(0, maxChars) };
}
