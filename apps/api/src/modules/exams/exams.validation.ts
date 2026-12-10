import { z } from 'zod';

const questionIds = z.array(z.string().uuid()).min(1).max(100).refine((ids) => new Set(ids).size === ids.length, 'Duplicate question ids');
export const createExamSchema = z.object({ classroomId: z.string().uuid(), title: z.string().trim().min(1).max(150), durationMinutes: z.number().int().min(5).max(300), questionIds }).strict();
export const updateExamSchema = z.object({ title: z.string().trim().min(1).max(150).optional(), durationMinutes: z.number().int().min(5).max(300).optional(), questionIds: questionIds.optional() }).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
export const examIdParamsSchema = z.object({ id: z.string().uuid() });
export const examListQuerySchema = z.object({ classroomId: z.string().uuid(), status: z.enum(['DRAFT', 'PENDING_CONFIRM', 'CONFIRMED']).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type ExamListQuery = z.infer<typeof examListQuerySchema>;
