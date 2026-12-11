import { z } from 'zod';
import { DifficultySchema, QuestionTypeSchema } from './question-bank.schema.js';

export const GenerateQuestionsInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    documentId: z.string().uuid(),
    chapterId: z.string().uuid().optional(),
    count: z.number().int().min(1).max(20),
    type: QuestionTypeSchema,
    difficulty: DifficultySchema.optional(),
  })
  .strict();

// JSON mà LLM lần 2 phải trả về (mục 5 docs/dac-ta-agent.md).
export const GeneratedQuestionOptionSchema = z.object({ content: z.string().trim().min(1).max(500), isCorrect: z.boolean() });
export const GeneratedQuestionSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  type: QuestionTypeSchema,
  difficulty: DifficultySchema,
  explanation: z.string().trim().max(5000).optional(),
  options: z.array(GeneratedQuestionOptionSchema).min(2).max(6),
});
export const GeneratedQuestionListSchema = z.array(GeneratedQuestionSchema).min(1);

export const GenerateQuestionsOutputSchema = z.object({
  created: z.array(z.object({ id: z.string().uuid(), content: z.string(), type: QuestionTypeSchema })),
});

export type GenerateQuestionsInput = z.infer<typeof GenerateQuestionsInputSchema>;
export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;
