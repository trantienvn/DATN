import type { Request, Response, NextFunction } from 'express';
import type { CreateUserBody, UpdateUserBody } from '@icourses/validation';
import { usersService } from './users.service.js';

export class UsersController {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await usersService.list();
      res.json({ data: users });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await usersService.create(req.body as CreateUserBody);
      res.status(201).json({ data: user });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await usersService.update(req.params.id as string, req.body as UpdateUserBody);
      res.json({ data: user });
    } catch (error) {
      next(error);
    }
  }
}

export const usersController = new UsersController();
