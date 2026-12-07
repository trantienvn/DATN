import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { usersController } from './users.controller.js';
import {
  createUserSchema,
  updateUserSchema,
  userIdParamsSchema,
} from './users.validation.js';

export const usersRouter = Router();

usersRouter.use(authenticate, requireRole('ADMIN'));

usersRouter.get('/', (req, res, next) => usersController.list(req, res, next));
usersRouter.post('/', validate(createUserSchema), (req, res, next) =>
  usersController.create(req, res, next),
);
usersRouter.patch(
  '/:id',
  validate(userIdParamsSchema, 'params'),
  validate(updateUserSchema),
  (req, res, next) => usersController.update(req, res, next),
);
