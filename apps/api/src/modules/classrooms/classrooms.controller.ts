import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { classroomsService } from './classrooms.service.js';

function currentUser(req: Request): { id: string; role: 'TEACHER' | 'STUDENT' } {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  if (req.user.role !== 'TEACHER' && req.user.role !== 'STUDENT') {
    throw new AppError('FORBIDDEN', 'This role cannot access classrooms');
  }
  return { id: req.user.id, role: req.user.role };
}

export class ClassroomsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const classroom = await classroomsService.create(currentUser(req).id, req.body.name);
      res.status(201).json({ data: classroom });
    } catch (error) { next(error); }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await classroomsService.list(currentUser(req), page, limit);
      res.json(result);
    } catch (error) { next(error); }
  }

  async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await classroomsService.getForMember(req.params.id as string, currentUser(req));
      res.json({ data });
    } catch (error) { next(error); }
  }

  async chapters(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await classroomsService.listChaptersForMember(
        req.params.id as string,
        currentUser(req),
      );
      res.json({ data });
    } catch (error) { next(error); }
  }

  async createChapter(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await classroomsService.createChapter(
        req.params.id as string,
        currentUser(req).id,
        req.body,
      );
      res.status(201).json({ data });
    } catch (error) { next(error); }
  }
}

export const classroomsController = new ClassroomsController();
