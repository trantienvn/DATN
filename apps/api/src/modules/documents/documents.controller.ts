import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import { documentsService } from './documents.service.js';

function userId(req: Request): string {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'Authentication required');
  return req.user.id;
}

export class DocumentsController {
  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) throw new AppError('UNPROCESSABLE_ENTITY', 'A document file is required');
      const data = await documentsService.upload(userId(req), req.params.id as string, req.file);
      res.status(201).json({ data: { id: data.id, fileName: data.fileName, mimeType: data.mimeType, createdAt: data.createdAt, textLength: data.extractedText?.length ?? 0 } });
    } catch (error) { next(error); }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try { res.json({ data: await documentsService.list(userId(req), req.params.id as string) }); } catch (error) { next(error); }
  }
}

export const documentsController = new DocumentsController();
