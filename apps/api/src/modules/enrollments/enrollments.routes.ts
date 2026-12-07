import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { enrollmentsController } from './enrollments.controller.js';
import { joinClassroomSchema } from './enrollments.validation.js';
import { classroomIdParamsSchema } from '../classrooms/classrooms.validation.js';

export const enrollmentsRouter = Router();
enrollmentsRouter.use(authenticate);

enrollmentsRouter.post(
  '/join',
  requireRole('STUDENT'),
  validate(joinClassroomSchema),
  (req, res, next) => enrollmentsController.join(req, res, next),
);
enrollmentsRouter.get(
  '/:id/students',
  requireRole('TEACHER'),
  validate(classroomIdParamsSchema, 'params'),
  (req, res, next) => enrollmentsController.students(req, res, next),
);
