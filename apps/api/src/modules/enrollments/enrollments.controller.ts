import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { enrollmentsService } from './enrollments.service.js';

function userId(req: Request): string {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  return req.user.id;
}

export class EnrollmentsController {
  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await enrollmentsService.join(userId(req), 'STUDENT', req.body.joinCode);
      res.status(201).json({ data });
    } catch (error) { next(error); }
  }

  async students(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await enrollmentsService.listStudents(
        req.params.id as string,
        userId(req),
      );
      res.json({ data });
    } catch (error) { next(error); }
  }
}

export const enrollmentsController = new EnrollmentsController();
