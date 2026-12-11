import { Router } from 'express';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { agentController } from './agent.controller.js';
import { createSessionSchema, paginationQuerySchema, sendMessageSchema, sessionIdParamsSchema, toolLogQuerySchema } from './agent.validation.js';

export const agentRouter = Router();
agentRouter.use(authenticate);
agentRouter.post('/sessions', requireRole('TEACHER'), validate(createSessionSchema), (req, res, next) => agentController.createSession(req, res, next));
agentRouter.get('/sessions', requireRole('TEACHER'), validate(paginationQuerySchema, 'query'), (req, res, next) => agentController.listSessions(req, res, next));
agentRouter.get('/sessions/:id/messages', requireRole('TEACHER'), validate(sessionIdParamsSchema, 'params'), validate(paginationQuerySchema, 'query'), (req, res, next) => agentController.listMessages(req, res, next));
agentRouter.post('/sessions/:id/messages', requireRole('TEACHER'), validate(sessionIdParamsSchema, 'params'), validate(sendMessageSchema), (req, res, next) => agentController.sendMessage(req, res, next));
agentRouter.get('/tool-logs', requireRole('TEACHER', 'ADMIN'), validate(toolLogQuerySchema, 'query'), (req, res, next) => agentController.listToolLogs(req, res, next));
