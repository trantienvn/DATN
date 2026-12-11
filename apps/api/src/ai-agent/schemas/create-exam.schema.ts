import { z } from 'zod';

export const CreateExamInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    title: z.string().trim().min(1).max(150),
    durationMinutes: z.number().int().min(5).max(300),
    questionIds: z.array(z.string().uuid()).min(1).max(100),
  })
  .strict();

export const CreateExamOutputSchema = z.object({
  examId: z.string().uuid(),
  status: z.literal('PENDING_CONFIRM'),
  questionCount: z.number().int().nonnegative(),
});

export type CreateExamToolInput = z.infer<typeof CreateExamInputSchema>;
