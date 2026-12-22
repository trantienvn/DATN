import type { ChangePasswordBody, LoginBody } from '@icourses/validation';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { signAccessToken } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { toPublicUser, type PublicUser } from '../users/user.mapper.js';
import { usersRepository } from '../users/users.repository.js';

export class AuthService {
  async login(input: LoginBody): Promise<{
    accessToken: string;
    tokenType: 'Bearer';
    expiresIn: string;
    user: PublicUser;
  }> {
    const user = await usersRepository.findByEmail(input.email.toLowerCase());
    if (!user) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new AppError('FORBIDDEN', 'Account is inactive');
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password');
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: env.JWT_EXPIRES_IN,
      user: toPublicUser(user),
    };
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await usersRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new AppError('UNAUTHORIZED', 'User not found or inactive');
    }
    return toPublicUser(user);
  }

  async changePassword(userId: string, input: ChangePasswordBody): Promise<void> {
    const user = await usersRepository.findById(userId);
    if (!user) {
      throw new AppError('UNAUTHORIZED', 'User not found');
    }

    const valid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!valid) {
      throw new AppError('UNAUTHORIZED', 'Current password is incorrect');
    }

    const passwordHash = await hashPassword(input.newPassword);
    await usersRepository.update(userId, { passwordHash });
  }

  logout(): { ok: true } {
    return { ok: true };
  }
}

export const authService = new AuthService();
