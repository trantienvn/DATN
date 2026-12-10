import { z } from 'zod';

export const GetClassResultsInputSchema = z
  .object({
    classroomId: z.string().uuid(),
    assignmentId: z.string().uuid().optional(),
  })
  .strict();

export const ClassResultsSchema = z.object({
  submitted: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  average: z.number().nonnegative(),
  distribution: z.record(z.string(), z.number().int().nonnegative()),
  topWrongQuestions: z.array(
    z.object({
      questionId: z.string().uuid(),
      content: z.string(),
      wrongCount: z.number().int().nonnegative(),
    }),
  ),
});

export type GetClassResultsInput = z.infer<typeof GetClassResultsInputSchema>;
export type ClassResults = z.infer<typeof ClassResultsSchema>;
