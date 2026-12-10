import { z } from 'zod';

export const documentClassroomParamsSchema = z.object({ id: z.string().uuid() });
