import type { Request, Response, NextFunction } from 'express';
import type { ChangePasswordBody, LoginBody } from '@icourses/validation';
import { AppError } from '../../lib/errors.js';
import { authService } from './auth.service.js';

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body as LoginBody);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async logout(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({ data: authService.logout() });
    } catch (error) {
      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('UNAUTHORIZED', 'Authentication required');
      }
      const user = await authService.me(req.user.id);
      res.json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('UNAUTHORIZED', 'Authentication required');
      }
      await authService.changePassword(req.user.id, req.body as ChangePasswordBody);
      res.json({ data: { ok: true } });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
