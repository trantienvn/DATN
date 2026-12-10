import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { assignmentIdParamsSchema } from '../assignments/assignments.validation.js';
import { resultsController } from './results.controller.js';

export const resultsRouter = Router();
resultsRouter.get('/:id/results', authenticate, requireRole('TEACHER'), validate(assignmentIdParamsSchema, 'params'), (req, res, next) => resultsController.getAssignmentResults(req, res, next));
resultsRouter.get('/:id/statistics', authenticate, requireRole('TEACHER'), validate(assignmentIdParamsSchema, 'params'), (req, res, next) => resultsController.getAssignmentStatistics(req, res, next));
