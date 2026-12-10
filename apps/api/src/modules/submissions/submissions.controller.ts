import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { submissionsService } from './submissions.service.js';

function user(req: Request) {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  return req.user;
}

export class SubmissionsController {
  async start(req: Request, res: Response, next: NextFunction) {
    try { res.status(201).json({ data: await submissionsService.start(user(req).id, req.params.id as string) }); }
    catch (error) { next(error); }
  }

  async autosave(req: Request, res: Response, next: NextFunction) {
    try { res.json({ data: await submissionsService.autosave(user(req).id, req.params.id as string, req.body) }); }
    catch (error) { next(error); }
  }

  async submit(req: Request, res: Response, next: NextFunction) {
    try { res.json({ data: await submissionsService.submit(user(req).id, req.params.id as string) }); }
    catch (error) { next(error); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const current = user(req);
      res.json({ data: await submissionsService.get(current.id, current.role, req.params.id as string) });
    } catch (error) { next(error); }
  }
}

export const submissionsController = new SubmissionsController();
