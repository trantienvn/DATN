import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { agentService, type AgentEvent } from './agent.service.js';

function user(req: Request) {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  return req.user;
}

export class AgentController {
  async createSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.status(201).json({ data: await agentService.createSession(user(req).id, req.body.title) }); } catch (error) { next(error); }
  }

  async listSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json(await agentService.listSessions(user(req).id, Number(req.query.page ?? 1), Number(req.query.limit ?? 20))); } catch (error) { next(error); }
  }

  async listMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json(await agentService.listMessages(user(req).id, req.params.id as string, Number(req.query.page ?? 1), Number(req.query.limit ?? 20))); } catch (error) { next(error); }
  }

  async sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    const controller = new AbortController();
    req.on('close', () => controller.abort());
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    try {
      await agentService.sendMessage(user(req).id, req.params.id as string, req.body, controller.signal, (event: AgentEvent) => {
        res.write(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`);
      });
      res.end();
    } catch (error) {
      if (!res.headersSent) next(error);
      else res.end();
    }
  }

  async listToolLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { const current = user(req); res.json(await agentService.listToolLogs(current.id, current.role, req.query as never)); } catch (error) { next(error); }
  }
}

export const agentController = new AgentController();
