import  db  from '../config/database';
import { proctoringSessions, proctoringRecordings } from '../db/schema/proctoring';
import { eq, and } from 'drizzle-orm';

// Type-safe LiveKit session status matching your schema enum
type ProctoringStatus = 'ACTIVE' | 'PAUSED' | 'ENDED' | 'DISCONNECTED';

export const livekitRepository = {
  /**
   * Create a new LiveKit proctoring session
   */
  createSession: async ({
    userId,
    testId,
    organizationId,
    sessionId,
    roomId,
    peerId,
    status = 'ACTIVE',
  }: {
    userId: string;
    testId: string;
    organizationId: string;
    sessionId: string;
    roomId?: string;
    peerId?: string;
    status?: ProctoringStatus;
  }) => {
    const [session] = await db
      .insert(proctoringSessions)
      .values({
        userId,
        testId,
        organizationId,
        sessionId,
        roomId: roomId || null,
        peerId: peerId || null,
        status,
        startedAt: new Date(),
      })
      .returning();

    return session;
  },

  /**
   * Find a session by sessionId
   */
  findBySessionId: async (sessionId: string) => {
    const [session] = await db
      .select()
      .from(proctoringSessions)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .limit(1);

    return session ?? null;
  },

  /**
   * List all sessions for a specific user
   */
  listByUser: async (userId: string) => {
    return await db
      .select()
      .from(proctoringSessions)
      .where(eq(proctoringSessions.userId, userId));
  },

  /**
   * Update session fields
   */
  updateSession: async (
    sessionId: string,
    data: Partial<{
      endedAt: Date;
      status?: ProctoringStatus;
      roomId?: string;
      peerId?: string;
      consentGiven?: boolean;
      consentTimestamp?: Date;
    }>
  ) => {
    const [updated] = await db
      .update(proctoringSessions)
      .set(data)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .returning();

    return updated ?? null;
  },

  /**
   * Delete a session
   */
  deleteSession: async (sessionId: string) => {
    const [deleted] = await db
      .delete(proctoringSessions)
      .where(eq(proctoringSessions.sessionId, sessionId))
      .returning();

    return deleted ?? null;
  },

  /**
   * Create a new recording entry
   */
  createRecording: async ({
    testId,
    recordingId,
    roomName,
    startedBy,
    metadata,
  }: {
    testId: string;
    recordingId: string;
    roomName: string;
    startedBy: string;
    metadata?: any;
  }) => {
    const [recording] = await db
      .insert(proctoringRecordings)
      .values({
        testId,
        recordingId,
        roomName,
        startedBy,
        status: 'RECORDING',
        metadata,
      })
      .returning();

    return recording;
  },

  /**
   * Find recording by recordingId (egressId)
   */
  findRecordingById: async (recordingId: string) => {
    const [recording] = await db
      .select()
      .from(proctoringRecordings)
      .where(eq(proctoringRecordings.recordingId, recordingId))
      .limit(1);

    return recording ?? null;
  },

  /**
   * List recordings by testId
   */
  listRecordingsByTest: async (testId: string) => {
    return await db
      .select()
      .from(proctoringRecordings)
      .where(eq(proctoringRecordings.testId, testId));
  },

  /**
   * Find active recording for a room
   */
  findActiveRecordingByRoom: async (roomName: string) => {
    const [recording] = await db
      .select()
      .from(proctoringRecordings)
      .where(
        and(
          eq(proctoringRecordings.roomName, roomName),
          eq(proctoringRecordings.status, 'RECORDING')
        )
      )
      .limit(1);

    return recording ?? null;
  },

  /**
   * Find active recording for a specific user and test
   * Prevents duplicate recordings for the same student
   */
  findActiveRecordingByUser: async (userId: string, testId: string) => {
    const [recording] = await db
      .select()
      .from(proctoringRecordings)
      .where(
        and(
          eq(proctoringRecordings.startedBy, userId),
          eq(proctoringRecordings.testId, testId),
          eq(proctoringRecordings.status, 'RECORDING')
        )
      )
      .limit(1);

    return recording ?? null;
  },

  /**
   * Update recording
   */
  updateRecording: async (
    recordingId: string,
    data: Partial<{
      status: 'RECORDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
      endedAt: Date;
      endedBy: string;
      fileUrl: string;
      fileSize: number;
      duration: number;
      metadata: any;
    }>
  ) => {
    const [updated] = await db
      .update(proctoringRecordings)
      .set(data)
      .where(eq(proctoringRecordings.recordingId, recordingId))
      .returning();

    return updated ?? null;
  },

  /**
   * Delete a recording
   */
  deleteRecording: async (recordingId: string) => {
    const [deleted] = await db
      .delete(proctoringRecordings)
      .where(eq(proctoringRecordings.recordingId, recordingId))
      .returning();

    return deleted ?? null;
  },
};