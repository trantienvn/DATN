import { z } from 'zod';

export const assignmentIdParamsSchema = z.object({ id: z.string().uuid() });
export const submissionIdParamsSchema = z.object({ id: z.string().uuid() });

export const startSubmissionResponseSchema = z.object({
  submissionId: z.string().uuid(),
  deadlineAt: z.string().datetime(),
  serverTime: z.string().datetime(),
  questions: z.array(z.object({
    id: z.string().uuid(),
    orderIndex: z.number().int(),
    content: z.string(),
    type: z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']),
    options: z.array(z.object({
      id: z.string().uuid(),
      content: z.string(),
      orderIndex: z.number().int(),
    })),
  })),
  savedAnswers: z.array(z.object({
    questionId: z.string().uuid(),
    selectedOptionIds: z.array(z.string().uuid()),
  })).optional(),
});

export const autosaveAnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionIds: z.array(z.string().uuid()).min(0),
});
export const autosaveAnswersSchema = z.object({
  answers: z.array(autosaveAnswerSchema).min(0).max(100),
}).strict();

export const submissionDetailSchema = z.object({
  id: z.string().uuid(),
  assignmentId: z.string().uuid(),
  status: z.enum(['IN_PROGRESS', 'SUBMITTED', 'GRADED']),
  startedAt: z.string().datetime(),
  deadlineAt: z.string().datetime(),
  submittedAt: z.string().datetime().nullable(),
  score: z.number().nullable(),
  questions: z.array(z.object({
    id: z.string().uuid(),
    content: z.string(),
    type: z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']),
    explanation: z.string().nullable(),
    options: z.array(z.object({
      id: z.string().uuid(),
      content: z.string(),
      orderIndex: z.number().int(),
      isCorrect: z.boolean(),
    })),
    selectedOptionIds: z.array(z.string().uuid()),
    isCorrect: z.boolean().nullable(),
    pointsAwarded: z.number().nullable(),
  })).nullable().describe('null before closeAt for students, full after closeAt or for teacher'),
});

export const studentResultRowSchema = z.object({
  studentId: z.string().uuid(),
  fullName: z.string(),
  email: z.string(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'GRADED']),
  score: z.number().nullable(),
  submittedAt: z.string().datetime().nullable(),
  submissionId: z.string().uuid().optional(),
});

export const statisticsSchema = z.object({
  enrolled: z.number().int(),
  submitted: z.number().int(),
  notSubmitted: z.number().int(),
  average: z.number().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  distribution: z.record(z.string(), z.number().int()),
  topWrongQuestions: z.array(z.object({
    questionId: z.string().uuid(),
    content: z.string(),
    wrongRate: z.number().min(0).max(1),
    answeredCount: z.number().int(),
  })),
});

export type AutosaveAnswersInput = z.infer<typeof autosaveAnswersSchema>;
