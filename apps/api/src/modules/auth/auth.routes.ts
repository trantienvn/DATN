import { Router } from 'express';
import { authenticate, validate } from '../../middlewares/index.js';
import { authController } from './auth.controller.js';
import { changePasswordSchema, loginSchema } from './auth.validation.js';

export const authRouter = Router();

authRouter.post('/login', validate(loginSchema), (req, res, next) =>
  authController.login(req, res, next),
);
authRouter.post('/logout', authenticate, (req, res, next) =>
  authController.logout(req, res, next),
);
authRouter.get('/me', authenticate, (req, res, next) => authController.me(req, res, next));
authRouter.patch('/password', authenticate, validate(changePasswordSchema), (req, res, next) =>
  authController.changePassword(req, res, next),
);
