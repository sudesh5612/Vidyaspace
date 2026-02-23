import { proctoringRepository } from './proctoring.repository';

export const proctoringService = {
  createSession: async (userId: string, testId: string, organizationId: string, sessionId: string) => {
    return await proctoringRepository.createSession({ userId, testId, organizationId, sessionId });
  },

  getSession: async (sessionId: string) => {
    return await proctoringRepository.findBySessionId(sessionId);
  },

  endSession: async (sessionId: string) => {
    return await proctoringRepository.updateSession(sessionId, { endedAt: new Date(), status: 'ENDED' });
  },

  deleteSession: async (sessionId: string) => {
    return await proctoringRepository.deleteSession(sessionId);
  },
};
