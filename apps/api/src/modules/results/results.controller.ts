import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { resultsService } from './results.service.js';

function user(req: Request) { if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required'); return req.user; }

export class ResultsController {
  async getAssignmentResults(req: Request, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 20;
      res.json(await resultsService.getAssignmentResults(user(req).id, req.params.id as string, page, limit));
    } catch (error) { next(error); }
  }

  async getAssignmentStatistics(req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ data: await resultsService.getAssignmentStatistics(user(req).id, req.params.id as string) });
    } catch (error) { next(error); }
  }
}

export const resultsController = new ResultsController();
