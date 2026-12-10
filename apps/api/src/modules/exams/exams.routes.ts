import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { examsController } from './exams.controller.js';
import { createExamSchema, examIdParamsSchema, examListQuerySchema, updateExamSchema } from './exams.validation.js';

export const examsRouter = Router();
examsRouter.use(authenticate, requireRole('TEACHER'));
examsRouter.post('/', validate(createExamSchema), (req, res, next) => examsController.create(req, res, next));
examsRouter.get('/', validate(examListQuerySchema, 'query'), (req, res, next) => examsController.list(req, res, next));
examsRouter.get('/:id', validate(examIdParamsSchema, 'params'), (req, res, next) => examsController.get(req, res, next));
examsRouter.patch('/:id', validate(examIdParamsSchema, 'params'), validate(updateExamSchema), (req, res, next) => examsController.update(req, res, next));
examsRouter.post('/:id/confirm', validate(examIdParamsSchema, 'params'), (req, res, next) => examsController.confirm(req, res, next));
