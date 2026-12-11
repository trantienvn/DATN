import { z } from 'zod';

export const createSessionSchema = z.object({ title: z.string().trim().min(1).max(150).optional() }).strict();
export const sessionIdParamsSchema = z.object({ id: z.string().uuid() });
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const sendMessageSchema = z.union([
  z.object({ content: z.string().trim().min(1).max(4000) }).strict(),
  z.object({ event: z.object({ type: z.enum(['exam_confirmed', 'assignment_confirmed']), id: z.string().uuid() }).strict() }).strict(),
]);
export const toolLogQuerySchema = paginationQuerySchema.extend({
  toolName: z.string().trim().min(1).optional(),
  status: z.enum(['SUCCESS', 'ERROR', 'DENIED']).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ToolLogQuery = z.infer<typeof toolLogQuerySchema>;
