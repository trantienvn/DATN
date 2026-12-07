import { z } from 'zod';
import { CreateUserBodySchema, UpdateUserBodySchema } from '@aoe/validation';

export const createUserSchema = CreateUserBodySchema;
export const updateUserSchema = UpdateUserBodySchema;
export const userIdParamsSchema = z.object({
  id: z.string().uuid(),
});
