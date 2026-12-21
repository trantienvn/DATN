import { z } from 'zod';

export const QuestionTypeSchema = z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']);
export const DifficultySchema = z.enum(['EASY', 'MEDIUM', 'HARD']);

export const SearchQuestionBankInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    chapterId: z.string().uuid().optional(),
    type: QuestionTypeSchema.optional(),
    difficulty: DifficultySchema.optional(),
    limit: z.number().int().min(1).max(50),
  })
  .strict();

export const QuestionSchema = z.object({
  id: z.string().uuid(),
  content: z.string(),
  type: QuestionTypeSchema,
  difficulty: DifficultySchema,
  chapter: z.object({ id: z.string().uuid(), name: z.string() }).nullable(),
});

export const SearchQuestionBankOutputSchema = z.array(QuestionSchema);

export type SearchQuestionBankInput = z.infer<typeof SearchQuestionBankInputSchema>;
export type Question = z.infer<typeof QuestionSchema>;
