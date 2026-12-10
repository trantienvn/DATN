import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { questionsController } from './questions.controller.js';
import { createQuestionSchema, questionIdParamsSchema, questionListQuerySchema, updateQuestionSchema } from './questions.validation.js';

export const questionsRouter = Router();
questionsRouter.use(authenticate, requireRole('TEACHER'));
questionsRouter.post('/', validate(createQuestionSchema), (req, res, next) => questionsController.create(req, res, next));
questionsRouter.get('/', validate(questionListQuerySchema, 'query'), (req, res, next) => questionsController.list(req, res, next));
questionsRouter.get('/:id', validate(questionIdParamsSchema, 'params'), (req, res, next) => questionsController.get(req, res, next));
questionsRouter.patch('/:id', validate(questionIdParamsSchema, 'params'), validate(updateQuestionSchema), (req, res, next) => questionsController.update(req, res, next));
questionsRouter.delete('/:id', validate(questionIdParamsSchema, 'params'), (req, res, next) => questionsController.delete(req, res, next));
questionsRouter.post('/:id/approve', validate(questionIdParamsSchema, 'params'), (req, res, next) => questionsController.approve(req, res, next));
