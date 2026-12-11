import { z } from 'zod';

export const AssignExamInputSchema = z
  .object({
    examId: z.string().uuid(),
    openAt: z.string().datetime(),
    closeAt: z.string().datetime(),
  })
  .strict();

export const AssignExamOutputSchema = z.object({
  assignmentId: z.string().uuid(),
  status: z.literal('PENDING_CONFIRM'),
});

export type AssignExamToolInput = z.infer<typeof AssignExamInputSchema>;
