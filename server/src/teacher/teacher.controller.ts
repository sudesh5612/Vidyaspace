// src/modules/teacher/teacher.controller.ts
import { Request, Response } from 'express';
import { teacherService } from './teacher.service';

export const teacherController = {
  create: async (req: Request, res: Response) => {
    const teacher = await teacherService.create(req.body);
    res.status(201).json(teacher);
  },

  get: async (req: Request, res: Response) => {
    const teacher = await teacherService.get(req.params.id);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    res.json(teacher);
  },

  list: async (req: Request, res: Response) => {
    const teachers = await teacherService.list(req.params.organizationId);
    res.json(teachers);
  },

  update: async (req: Request, res: Response) => {
    const updated = await teacherService.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Teacher not found' });
    res.json(updated);
  },

  delete: async (req: Request, res: Response) => {
    const deleted = await teacherService.delete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Teacher not found' });
    res.json({ message: 'Teacher deleted' });
  },
};
