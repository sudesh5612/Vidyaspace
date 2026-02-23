import  db  from '../config/database';
import { proctoringSessions } from '../db/schema/proctoring';
import { eq } from 'drizzle-orm';

export const proctoringRepository = {
  createSession: async ({
    userId,
    testId,
    organizationId,
    sessionId,
  }: {
    userId: string;
    testId: string;
    organizationId: string;
    sessionId: string;
  }) => {
    const [session] = await db
      .insert(proctoringSessions)
      .values({
        userId,
        testId,
        organizationId,
        sessionId,
        status: 'ACTIVE',
        startedAt: new Date(),
      })
      .returning();
    return session;
  },

  findBySessionId: async (sessionId: string) => {
    const [session] = await db
      .select()
      .from(proctoringSessions)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .limit(1);
    return session ?? null;
  },

  updateSession: async (sessionId: string, data: Partial<{ endedAt: Date; status: 'ACTIVE' | 'PAUSED' | 'ENDED' | 'DISCONNECTED' }>) => {
    const [updated] = await db
      .update(proctoringSessions)
      .set(data)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .returning();
    return updated ?? null;
  },

  deleteSession: async (sessionId: string) => {
    const [deleted] = await db
      .delete(proctoringSessions)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .returning();
    return deleted ?? null;
  },
};
