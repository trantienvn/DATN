import jwt from 'jsonwebtoken';
import type { Role } from '@icourses/validation';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

export type JwtPayload = {
  sub: string;
  role: Role;
  email: string;
};

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== 'object' || decoded === null) {
      throw new AppError('UNAUTHORIZED', 'Invalid token');
    }

    const { sub, role, email } = decoded as Partial<JwtPayload>;
    if (!sub || !role || !email) {
      throw new AppError('UNAUTHORIZED', 'Invalid token payload');
    }

    return { sub, role, email };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('UNAUTHORIZED', 'Invalid or expired token');
  }
}
