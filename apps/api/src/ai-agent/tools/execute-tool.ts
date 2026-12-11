import { assertClassroomOwnership } from '../guardrails/guardrails.js';
import type { ClassroomAccessService } from '../services.js';
import type { AgentToolContext, AgentToolResult } from './tool-types.js';
import type { ZodType } from 'zod';

export async function executeOwnedTool<T>(
  context: AgentToolContext,
  input: unknown,
  inputSchema: ZodType<T>,
  access: ClassroomAccessService,
  run: (parsed: T, context: AgentToolContext) => Promise<unknown>,
): Promise<AgentToolResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { status: 'ERROR', error: parsed.error.message };

  try {
    await assertClassroomOwnership(access, (parsed.data as { classroomId: string }).classroomId, context.userId);
  } catch {
    return { status: 'DENIED', error: 'Không tìm thấy lớp học hoặc bạn không sở hữu lớp này.' };
  }

  try {
    return { status: 'SUCCESS', data: await run(parsed.data, context) };
  } catch (error) {
    return { status: 'ERROR', error: error instanceof Error ? error.message : 'Tool failed' };
  }
}
