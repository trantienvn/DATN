import type { User } from '@prisma/client';

export type PublicUser = {
  id: string;
  email: string;
  fullName: string;
  role: User['role'];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
