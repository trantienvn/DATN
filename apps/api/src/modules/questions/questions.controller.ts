import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { questionsService } from './questions.service.js';

function userId(req: Request): string {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  return req.user.id;
}

export class QuestionsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.status(201).json({ data: await questionsService.create(userId(req), req.body) }); } catch (error) { next(error); }
  }
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json(await questionsService.list(userId(req), req.query as never)); } catch (error) { next(error); }
  }
  async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await questionsService.get(userId(req), req.params.id as string) }); } catch (error) { next(error); }
  }
  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await questionsService.update(userId(req), req.params.id as string, req.body) }); } catch (error) { next(error); }
  }
  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { await questionsService.delete(userId(req), req.params.id as string); res.json({ data: { ok: true } }); } catch (error) { next(error); }
  }
  async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await questionsService.approve(userId(req), req.params.id as string) }); } catch (error) { next(error); }
  }
}

export const questionsController = new QuestionsController();
