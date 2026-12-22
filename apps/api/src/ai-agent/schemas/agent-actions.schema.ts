import { z } from 'zod';
import { validateQuestionOptions } from '@icourses/validation';

const QuestionTypeEnum = z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']);
const QuestionDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);

export const GenerateQuestionsInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    documentId: z.string().uuid(),
    chapterId: z.string().uuid().optional(),
    count: z.number().int().min(1).max(20),
    type: QuestionTypeEnum,
    difficulty: QuestionDifficultyEnum.optional(),
  })
  .strict();

export const GeneratedQuestionItemSchema = z
  .object({
    content: z.string().trim().min(1).max(2000),
    type: QuestionTypeEnum,
    difficulty: QuestionDifficultyEnum,
    explanation: z.string().trim().max(2000).optional(),
    options: z
      .array(
        z.object({
          content: z.string().trim().min(1).max(500),
          isCorrect: z.boolean(),
        }),
      )
      .min(2)
      .max(6),
  })
  .superRefine((val, ctx) => {
    const error = validateQuestionOptions(val.type, val.options);
    if (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error,
        path: ['options'],
      });
    }
  });

export const GeneratedQuestionsPayloadSchema = z.array(GeneratedQuestionItemSchema).min(1).max(20);

export type GeneratedQuestionsPayload = z.infer<typeof GeneratedQuestionsPayloadSchema>;

export const CreateExamInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    title: z.string().trim().min(1).max(200),
    durationMinutes: z.number().int().min(1).max(300),
    questionIds: z.array(z.string().uuid()).min(1).max(100),
  })
  .strict();

export const AssignExamInputSchema = z
  .object({
    examId: z.string().uuid(),
    openAt: z.string().datetime(),
    closeAt: z.string().datetime(),
  })
  .strict();
