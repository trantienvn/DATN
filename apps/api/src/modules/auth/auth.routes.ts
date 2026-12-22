import { Router } from 'express';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { authenticate, validate } from '../../middlewares/index.js';
import { authController } from './auth.controller.js';
import { changePasswordSchema, loginSchema } from './auth.validation.js';

export const authRouter = Router();

const attempts = new Map<string, number>();
setInterval(() => attempts.clear(), 60_000).unref();

authRouter.post('/login', (req, _res, next) => {
  const ip = req.ip ?? 'unknown';
  const count = (attempts.get(ip) ?? 0) + 1;
  attempts.set(ip, count);
  if (count > env.LOGIN_RATE_LIMIT_PER_MINUTE) {
    return next(new AppError('TOO_MANY_REQUESTS', 'Too many login attempts. Retry in a minute.'));
  }
  next();
}, validate(loginSchema), (req, res, next) =>
  authController.login(req, res, next),
);
authRouter.post('/logout', authenticate, (req, res, next) =>
  authController.logout(req, res, next),
);
authRouter.get('/me', authenticate, (req, res, next) => authController.me(req, res, next));
authRouter.patch('/password', authenticate, validate(changePasswordSchema), (req, res, next) =>
  authController.changePassword(req, res, next),
);
