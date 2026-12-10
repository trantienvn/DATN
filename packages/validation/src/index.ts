import { z } from 'zod';

export const RoleSchema = z.enum(['ADMIN', 'TEACHER', 'STUDENT']);
export type Role = z.infer<typeof RoleSchema>;

export const LoginBodySchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export type LoginBody = z.infer<typeof LoginBodySchema>;
export const ChangePasswordBodySchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) });
export type ChangePasswordBody = z.infer<typeof ChangePasswordBodySchema>;
export const CreateUserBodySchema = z.object({ email: z.string().email(), password: z.string().min(8), fullName: z.string().min(1).max(200), role: RoleSchema, isActive: z.boolean().optional().default(true) });
export type CreateUserBody = z.infer<typeof CreateUserBodySchema>;
export const UpdateUserBodySchema = z.object({ email: z.string().email().optional(), fullName: z.string().min(1).max(200).optional(), role: RoleSchema.optional(), isActive: z.boolean().optional(), password: z.string().min(8).optional() }).refine((value) => Object.keys(value).length > 0, { message: 'At least one field must be provided' });
export type UpdateUserBody = z.infer<typeof UpdateUserBodySchema>;
export const UserPublicSchema = z.object({ id: z.string().uuid(), email: z.string().email(), fullName: z.string(), role: RoleSchema, isActive: z.boolean(), createdAt: z.string().datetime(), updatedAt: z.string().datetime() });
export type UserPublic = z.infer<typeof UserPublicSchema>;
export const AuthTokenResponseSchema = z.object({ accessToken: z.string(), tokenType: z.literal('Bearer'), expiresIn: z.string(), user: UserPublicSchema });
export type AuthTokenResponse = z.infer<typeof AuthTokenResponseSchema>;

export const QuestionTypeSchema = z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']);
export const DifficultySchema = z.enum(['EASY', 'MEDIUM', 'HARD']);
export const QuestionStatusSchema = z.enum(['DRAFT', 'APPROVED']);
export const QuestionSourceSchema = z.enum(['MANUAL', 'AI']);
export const QuestionOptionInputSchema = z.object({ content: z.string().trim().min(1).max(500), isCorrect: z.boolean() });
export type QuestionOptionInput = z.infer<typeof QuestionOptionInputSchema>;

export function validateQuestionOptions(type: z.infer<typeof QuestionTypeSchema>, options: QuestionOptionInput[]): string | undefined {
  if (type === 'TRUE_FALSE' && options.length !== 2) return 'TRUE_FALSE must have exactly 2 options';
  if (type !== 'TRUE_FALSE' && (options.length < 2 || options.length > 6)) return 'Choice questions must have 2 to 6 options';
  const correct = options.filter((option) => option.isCorrect).length;
  if (type === 'SINGLE_CHOICE' && correct !== 1) return 'SINGLE_CHOICE must have exactly 1 correct option';
  if (type === 'MULTIPLE_CHOICE' && correct < 1) return 'MULTIPLE_CHOICE must have at least 1 correct option';
  if (type === 'TRUE_FALSE' && correct !== 1) return 'TRUE_FALSE must have exactly 1 correct option';
  return undefined;
}
