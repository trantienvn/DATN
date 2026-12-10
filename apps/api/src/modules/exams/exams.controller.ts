import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { examsService } from './exams.service.js';

function userId(req: Request): string { if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required'); return req.user.id; }

export class ExamsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.status(201).json({ data: await examsService.create(userId(req), req.body) }); } catch (error) { next(error); } }
  async list(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.json(await examsService.list(userId(req), req.query as never)); } catch (error) { next(error); } }
  async get(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.json({ data: await examsService.get(userId(req), req.params.id as string) }); } catch (error) { next(error); } }
  async update(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.json({ data: await examsService.update(userId(req), req.params.id as string, req.body) }); } catch (error) { next(error); } }
  async confirm(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.json({ data: await examsService.confirm(userId(req), req.params.id as string) }); } catch (error) { next(error); } }
}

export const examsController = new ExamsController();
