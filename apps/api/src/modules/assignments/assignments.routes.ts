import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { assignmentsController } from './assignments.controller.js';
import { submissionsController } from '../submissions/submissions.controller.js';
import { assignmentIdParamsSchema, assignmentListQuerySchema, createAssignmentSchema } from './assignments.validation.js';

export const assignmentsRouter = Router();
assignmentsRouter.use(authenticate);
assignmentsRouter.post('/', requireRole('TEACHER'), validate(createAssignmentSchema), (req, res, next) => assignmentsController.create(req, res, next));
assignmentsRouter.post('/:id/confirm', requireRole('TEACHER'), validate(assignmentIdParamsSchema, 'params'), (req, res, next) => assignmentsController.confirm(req, res, next));
assignmentsRouter.post('/:id/start', requireRole('STUDENT'), validate(assignmentIdParamsSchema, 'params'), (req, res, next) => submissionsController.start(req, res, next));
assignmentsRouter.get('/', requireRole('TEACHER', 'STUDENT'), validate(assignmentListQuerySchema, 'query'), (req, res, next) => assignmentsController.list(req, res, next));
