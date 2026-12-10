import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { submissionsController } from './submissions.controller.js';
import { autosaveAnswersSchema, submissionIdParamsSchema } from './submissions.validation.js';

export const submissionsRouter = Router();
submissionsRouter.use(authenticate);
submissionsRouter.put('/:id/answers', requireRole('STUDENT'), validate(submissionIdParamsSchema, 'params'), validate(autosaveAnswersSchema), (req, res, next) => submissionsController.autosave(req, res, next));
submissionsRouter.post('/:id/submit', requireRole('STUDENT'), validate(submissionIdParamsSchema, 'params'), (req, res, next) => submissionsController.submit(req, res, next));
submissionsRouter.get('/:id', requireRole('TEACHER', 'STUDENT'), validate(submissionIdParamsSchema, 'params'), (req, res, next) => submissionsController.get(req, res, next));
