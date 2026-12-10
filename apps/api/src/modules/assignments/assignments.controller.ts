import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { assignmentsService } from './assignments.service.js';

function user(req: Request) { if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required'); return req.user; }

export class AssignmentsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.status(201).json({ data: await assignmentsService.create(user(req).id, req.body) }); } catch (error) { next(error); } }
  async confirm(req: Request, res: Response, next: NextFunction): Promise<void> { try { res.json({ data: await assignmentsService.confirm(user(req).id, req.params.id as string) }); } catch (error) { next(error); } }
  async list(req: Request, res: Response, next: NextFunction): Promise<void> { try { const current = user(req); res.json(await assignmentsService.list(current.id, current.role, req.query.classroomId as string | undefined)); } catch (error) { next(error); } }
}

export const assignmentsController = new AssignmentsController();
