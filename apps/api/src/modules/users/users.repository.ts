import type { Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

export class UsersRepository {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  list(): Promise<User[]> {
    return prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  }

  create(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    role: Role;
    isActive: boolean;
  }): Promise<User> {
    return prisma.user.create({ data });
  }

  update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return prisma.user.update({ where: { id }, data });
  }
}

export const usersRepository = new UsersRepository();
