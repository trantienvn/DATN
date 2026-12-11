import { ZodError, type ZodTypeAny } from 'zod';
import type { ClassroomAccessService } from '../services.js';

export const ALLOWED_TOOL_NAMES = [
  'search_question_bank',
  'get_class_results',
  'generate_questions',
  'create_exam',
  'assign_exam',
] as const;
export const MAX_TOOL_ROUNDS = 6;
export const MAX_VALIDATION_RETRIES = 2;

export function isAllowedToolName(name: string): name is (typeof ALLOWED_TOOL_NAMES)[number] {
  return (ALLOWED_TOOL_NAMES as readonly string[]).includes(name);
}

export function validateToolInput(schema: ZodTypeAny, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true as const, value: result.data };
  return { ok: false as const, error: formatZodError(result.error) };
}

export async function assertClassroomOwnership(
  access: ClassroomAccessService,
  classroomId: string,
  userId: string,
): Promise<void> {
  if (!(await access.ownsClassroom(classroomId, userId))) {
    throw new Error('Classroom is not owned by the current teacher');
  }
}

function formatZodError(error: ZodError): string {
  return error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ');
}
