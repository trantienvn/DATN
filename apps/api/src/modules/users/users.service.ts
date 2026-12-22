import type { CreateUserBody, UpdateUserBody } from '@icourses/validation';
import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { hashPassword } from '../../lib/password.js';
import { toPublicUser, type PublicUser } from './user.mapper.js';
import { usersRepository } from './users.repository.js';

export class UsersService {
  async list(): Promise<PublicUser[]> {
    const users = await usersRepository.list();
    return users.map(toPublicUser);
  }

  async requireActiveStudent(userId: string): Promise<void> {
    const user = await usersRepository.findActiveStatus(userId);
    if (!user || !user.isActive) {
      throw new AppError('FORBIDDEN', 'Inactive students cannot join classrooms');
    }
  }

  async create(input: CreateUserBody): Promise<PublicUser> {
    const existing = await usersRepository.findByEmail(input.email.toLowerCase());
    if (existing) {
      throw new AppError('CONFLICT', 'Email already in use');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await usersRepository.create({
      email: input.email.toLowerCase(),
      passwordHash,
      fullName: input.fullName,
      role: input.role,
      isActive: input.isActive ?? true,
    });

    return toPublicUser(user);
  }

  async update(id: string, input: UpdateUserBody): Promise<PublicUser> {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'User not found');
    }

    if (input.email && input.email.toLowerCase() !== existing.email) {
      const clash = await usersRepository.findByEmail(input.email.toLowerCase());
      if (clash) {
        throw new AppError('CONFLICT', 'Email already in use');
      }
    }

    try {
      const user = await usersRepository.update(id, {
        ...(input.email !== undefined ? { email: input.email.toLowerCase() } : {}),
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.password !== undefined
          ? { passwordHash: await hashPassword(input.password) }
          : {}),
      });
      return toPublicUser(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new AppError('NOT_FOUND', 'User not found');
      }
      throw error;
    }
  }
}

export const usersService = new UsersService();
