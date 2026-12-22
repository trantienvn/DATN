import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../lib/jwt.js';
import { AppError } from '../lib/errors.js';
import { usersRepository } from '../modules/users/users.repository.js';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new AppError('UNAUTHORIZED', 'Authentication required'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError('UNAUTHORIZED', 'Authentication required'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    // Đọc lại trạng thái và vai trò: khóa tài khoản hay đổi vai trò có hiệu lực ngay, không chờ JWT hết hạn.
    const user = await usersRepository.findActiveStatus(payload.sub);
    if (!user?.isActive) throw new AppError('UNAUTHORIZED', 'Account is locked or no longer exists');
    req.user = {
      id: payload.sub,
      role: user.role,
      email: payload.email,
    };
    next();
  } catch (error) {
    next(error);
  }
}
