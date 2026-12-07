import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { classroomsController } from './classrooms.controller.js';
import {
  classroomIdParamsSchema,
  createChapterSchema,
  createClassroomSchema,
  paginationQuerySchema,
} from './classrooms.validation.js';

export const classroomsRouter = Router();
classroomsRouter.use(authenticate);

classroomsRouter.post(
  '/',
  requireRole('TEACHER'),
  validate(createClassroomSchema),
  (req, res, next) => classroomsController.create(req, res, next),
);
classroomsRouter.get(
  '/',
  requireRole('TEACHER', 'STUDENT'),
  validate(paginationQuerySchema, 'query'),
  (req, res, next) => classroomsController.list(req, res, next),
);
classroomsRouter.get(
  '/:id/chapters',
  requireRole('TEACHER', 'STUDENT'),
  validate(classroomIdParamsSchema, 'params'),
  (req, res, next) => classroomsController.chapters(req, res, next),
);
classroomsRouter.post(
  '/:id/chapters',
  requireRole('TEACHER'),
  validate(classroomIdParamsSchema, 'params'),
  validate(createChapterSchema),
  (req, res, next) => classroomsController.createChapter(req, res, next),
);
classroomsRouter.get(
  '/:id',
  requireRole('TEACHER', 'STUDENT'),
  validate(classroomIdParamsSchema, 'params'),
  (req, res, next) => classroomsController.get(req, res, next),
);
