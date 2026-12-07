import { z } from 'zod';

export const createClassroomSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const createChapterSchema = z.object({
  name: z.string().trim().min(1).max(100),
  orderIndex: z.number().int().min(0).optional(),
});

export const classroomIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
