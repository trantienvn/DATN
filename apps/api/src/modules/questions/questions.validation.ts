import { z } from 'zod';
import { DifficultySchema, QuestionOptionInputSchema, QuestionSourceSchema, QuestionStatusSchema, QuestionTypeSchema, validateQuestionOptions } from '@icourses/validation';

export const createQuestionSchema = z.object({
  classroomId: z.string().uuid(),
  chapterId: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(1).max(2000),
  explanation: z.string().trim().max(5000).optional().nullable(),
  type: QuestionTypeSchema,
  difficulty: DifficultySchema.default('MEDIUM'),
  status: QuestionStatusSchema.optional(),
  source: QuestionSourceSchema.default('MANUAL'),
  options: z.array(QuestionOptionInputSchema).min(1),
}).superRefine((value, ctx) => {
  const error = validateQuestionOptions(value.type, value.options);
  if (error) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: error });
});

export const updateQuestionSchema = z.object({
  content: z.string().trim().min(1).max(2000).optional(),
  explanation: z.string().trim().max(5000).optional().nullable(),
  chapterId: z.string().uuid().optional().nullable(),
  difficulty: DifficultySchema.optional(),
  options: z.array(QuestionOptionInputSchema).optional(),
}).strict();

export const questionIdParamsSchema = z.object({ id: z.string().uuid() });
export const questionListQuerySchema = z.object({
  classroomId: z.string().uuid(), chapterId: z.string().uuid().optional(), type: QuestionTypeSchema.optional(), difficulty: DifficultySchema.optional(), status: QuestionStatusSchema.optional(), source: QuestionSourceSchema.optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type QuestionListQuery = z.infer<typeof questionListQuerySchema>;
