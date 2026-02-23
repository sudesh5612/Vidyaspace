import { Request, Response } from 'express';
import { proctoringService } from './proctoring.service';

export const proctoringController = {
  createSession: async (req: Request, res: Response) => {
    const { userId, testId, organizationId, sessionId } = req.body;
    const session = await proctoringService.createSession(userId, testId, organizationId, sessionId);
    res.json({ success: true, session });
  },

  getSession: async (req: Request, res: Response) => {
    const { sessionId } = req.params;
    const session = await proctoringService.getSession(sessionId);
    res.json({ success: true, session });
  },

  endSession: async (req: Request, res: Response) => {
    const { sessionId } = req.params;
    const session = await proctoringService.endSession(sessionId);
    res.json({ success: true, session });
  },

  deleteSession: async (req: Request, res: Response) => {
    const { sessionId } = req.params;
    const session = await proctoringService.deleteSession(sessionId);
    res.json({ success: true, session });
  },
};
