import { z } from 'zod';

export const createAssignmentSchema = z.object({ examId: z.string().uuid(), classroomId: z.string().uuid(), openAt: z.string().datetime(), closeAt: z.string().datetime() }).strict();
export const assignmentIdParamsSchema = z.object({ id: z.string().uuid() });
export const assignmentListQuerySchema = z.object({ classroomId: z.string().uuid().optional() });
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
