import { z } from 'zod';

export const RoleSchema = z.enum(['ADMIN', 'TEACHER', 'STUDENT']);
export type Role = z.infer<typeof RoleSchema>;

export const LoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginBody = z.infer<typeof LoginBodySchema>;

export const ChangePasswordBodySchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});
export type ChangePasswordBody = z.infer<typeof ChangePasswordBodySchema>;

export const CreateUserBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1).max(200),
  role: RoleSchema,
  isActive: z.boolean().optional().default(true),
});
export type CreateUserBody = z.infer<typeof CreateUserBodySchema>;

export const UpdateUserBodySchema = z
  .object({
    email: z.string().email().optional(),
    fullName: z.string().min(1).max(200).optional(),
    role: RoleSchema.optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
export type UpdateUserBody = z.infer<typeof UpdateUserBodySchema>;

export const UserPublicSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  role: RoleSchema,
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserPublic = z.infer<typeof UserPublicSchema>;

export const AuthTokenResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.literal('Bearer'),
  expiresIn: z.string(),
  user: UserPublicSchema,
});
export type AuthTokenResponse = z.infer<typeof AuthTokenResponseSchema>;
