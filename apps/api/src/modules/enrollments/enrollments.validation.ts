import { z } from 'zod';

export const joinClassroomSchema = z.object({
  joinCode: z.string().trim().length(8).transform((value) => value.toUpperCase()),
});
