// src/livekit/livekit.service.ts
import { 
  AccessToken, 
  RoomServiceClient, 
  EgressClient, 
  EncodedFileType, 
  EncodedFileOutput,
  S3Upload,
  AudioCodec,
  VideoCodec
} from 'livekit-server-sdk';
import { config } from '../config/env';
import { livekitRepository } from './livekit.repository';
import logger from '../config/logger';
import { canProctorTests } from '../utils/permissions';
import crypto from 'crypto';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME, PUBLIC_URL_BASE } from '../config/s3';

// Initialize LiveKit clients
const roomClient = new RoomServiceClient(
  config.livekit.url,
  config.livekit.apiKey,
  config.livekit.apiSecret
);

const egressClient = new EgressClient(
  config.livekit.url,
  config.livekit.apiKey,
  config.livekit.apiSecret
);

/**
 * Generate deterministic room name for test proctoring
 * No timestamp - same test always gets same room
 */
const generateProctoringRoomName = (testId: string, organizationId: string): string => {
  return `proctoring-${organizationId}-test-${testId}`;
};

/**
 * Generate unique participant identity
 * Uses UUID instead of Date.now() for better uniqueness
 */
const generateParticipantIdentity = (userId: string, role: string): string => {
  const uniqueId = crypto.randomUUID().split('-')[0]; // Short UUID prefix
  return `${role}-${userId}-${uniqueId}`;
};

/**
 * Generate session ID using UUID
 */
const generateSessionId = (userId: string, testId: string): string => {
  return `session-${testId}-${userId}-${crypto.randomUUID()}`;
};

export const livekitService = {
  /**
   * Generate a LiveKit access token for a user
   */
  generateToken: async (params: {
    userId: string;
    userName: string;
    role: 'student' | 'proctor' | 'admin';
    testId: string;
    organizationId: string;
    metadata?: Record<string, any>;
  }) => {
    const { userId, userName, role, testId, organizationId, metadata = {} } = params;

    try {
      const roomName = generateProctoringRoomName(testId, organizationId);
      const identity = generateParticipantIdentity(userId, role);

      // Create AccessToken
      const at = new AccessToken(
        config.livekit.apiKey,
        config.livekit.apiSecret,
        {
          identity,
          name: userName,
          metadata: JSON.stringify({
            userId,
            role,
            testId,
            organizationId,
            ...metadata,
          }),
        }
      );

      // Set permissions based on role
      const isProctorOrAdmin = role === 'proctor' || role === 'admin' || canProctorTests(role);
      if (isProctorOrAdmin) {
        // Proctor/Admin: Can view all streams, can publish for peer connection
        at.addGrant({
          roomJoin: true,
          room: roomName,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
          canUpdateOwnMetadata: true,
          hidden: false, // Proctors are visible in the room
        });
      } else {
        // Student: Can publish camera/screen, limited viewing
        at.addGrant({
          roomJoin: true,
          room: roomName,
          canPublish: true,
          canSubscribe: true, // Can see proctor presence
          canPublishData: true,
          canUpdateOwnMetadata: true,
          hidden: false,
        });
      }

      const token = await at.toJwt();

      // Create session in database
      const sessionId = generateSessionId(userId, testId);
      await livekitRepository.createSession({
        userId,
        testId,
        organizationId,
        sessionId,
        roomId: roomName,
        status: 'ACTIVE',
      });

      logger.info('[LiveKit] Token generated', { userId, role, testId, roomName });

      return {
        token,
        roomName,
        identity,
        sessionId,
        url: config.livekit.url,
      };
    } catch (error) {
      logger.error('[LiveKit] Token generation failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
        testId,
      });
      throw error;
    }
  },

  /**
   * Start recording a proctoring session for an individual student
   * Each student gets their own recording
   * Uploads directly to DigitalOcean Spaces (S3-compatible)
   */
  startRecording: async (params: {
    roomName: string;
    testId: string;
    organizationId: string;
    startedBy: string;
    participantIdentity: string; // Identity of the student to record
  }) => {
    const { roomName, testId, organizationId, startedBy, participantIdentity } = params;
    
    try {
      // Check if there's already an active recording for this specific user
      const existingRecording = await livekitRepository.findActiveRecordingByUser(startedBy, testId);
      if (existingRecording) {
        logger.warn('[LiveKit] Recording already active for user', { 
          userId: startedBy,
          testId,
          existingRecordingId: existingRecording.recordingId 
        });
        
        // Return existing recording info instead of creating duplicate
        const metadata = existingRecording.metadata as any;
        return {
          egressId: existingRecording.recordingId,
          recordingId: existingRecording.recordingId,
          roomName,
          status: 'RECORDING_ACTIVE',
          fileUrl: existingRecording.fileUrl || `${PUBLIC_URL_BASE}/${metadata?.s3Key || ''}`,
          startedAt: existingRecording.startedAt.toISOString(),
          isExisting: true,
        };
      }

      // Generate S3 key for the individual student recording
      const timestamp = Date.now();
      const fileName = `student-${startedBy}-${testId}-${timestamp}.mp4`;
      const s3Key = `recordings/${organizationId}/${testId}/${fileName}`;
      
      // Configure direct upload to DigitalOcean Spaces (S3-compatible)
      const s3Upload = new S3Upload({
        accessKey: config.storage.accessKeyId,
        secret: config.storage.secretAccessKey,
        region: config.storage.region,
        endpoint: config.storage.endpoint,
        bucket: config.storage.bucket,
        forcePathStyle: false, // DO Spaces uses virtual-hosted style
      });

      // Create encoded file output for individual student recording
      const fileOutput = new EncodedFileOutput({
        fileType: EncodedFileType.MP4,
        filepath: s3Key,
      });

      // Attach S3 upload to the output field
      fileOutput.output = {
        case: 's3',
        value: s3Upload
      } as any;

      // Create outputs object with file output
      const outputs = {
        file: fileOutput
      };

      // Start PARTICIPANT egress - records ONLY this specific student's camera and audio
      // screenShare: false means we only record camera + microphone, not screen sharing
      // This automatically handles when participant mutes/unmutes or turns camera on/off
      const egressInfo = await egressClient.startParticipantEgress(
        roomName,
        participantIdentity,
        outputs,
        {
          screenShare: false, // Record camera + audio only, not screen share
          encodingOptions: {
            width: 1280,
            height: 720,
            framerate: 30,
            audioCodec: AudioCodec.AAC,
            audioBitrate: 128,
            videoCodec: VideoCodec.H264_HIGH,
            videoBitrate: 3000,
            keyFrameInterval: 2,
          } as any,
        }
      );

      logger.info('[LiveKit] Individual participant recording started, saving to database', {
        egressId: egressInfo.egressId,
        roomName,
        testId,
        userId: startedBy,
        participantIdentity,
      });

      // Calculate expected file URL
      const fileUrl = `${PUBLIC_URL_BASE}/${s3Key}`;

      // Save recording info to database with error handling
      let savedRecording;
      try {
        savedRecording = await livekitRepository.createRecording({
          testId,
          recordingId: egressInfo.egressId,
          roomName,
          startedBy,
          metadata: {
            organizationId,
            s3Key,
            fileName,
            participantIdentity,
            userId: startedBy,
            recordingType: 'individual', // Mark as individual recording
            startedAt: new Date().toISOString(),
          },
        });

        logger.info('[LiveKit] Individual recording saved to database successfully', {
          egressId: egressInfo.egressId,
          recordingId: savedRecording.id,
          databaseRecordingId: savedRecording.recordingId,
          roomName,
          testId,
          userId: startedBy,
          s3Key,
        });
      } catch (dbError) {
        logger.error('[LiveKit] CRITICAL: Failed to save recording to database', {
          error: dbError instanceof Error ? dbError.message : 'Unknown error',
          stack: dbError instanceof Error ? dbError.stack : undefined,
          egressId: egressInfo.egressId,
          roomName,
          testId,
          userId: startedBy,
        });
        
        // Recording started in LiveKit but failed to save to DB
        // Try to stop it to avoid orphaned recordings
        try {
          await egressClient.stopEgress(egressInfo.egressId);
          logger.info('[LiveKit] Stopped orphaned recording after DB failure', { 
            egressId: egressInfo.egressId 
          });
        } catch (stopError) {
          logger.error('[LiveKit] Failed to stop orphaned recording', { 
            egressId: egressInfo.egressId,
            stopError: stopError instanceof Error ? stopError.message : 'Unknown'
          });
        }
        
        throw new Error(`Recording started in LiveKit but failed to save to database: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`);
      }

      logger.info('[LiveKit] Individual student recording started with direct S3 upload', {
        egressId: egressInfo.egressId,
        recordingId: savedRecording.id,
        roomName,
        testId,
        userId: startedBy,
        participantIdentity,
        s3Key,
      });

      return {
        egressId: egressInfo.egressId,
        recordingId: egressInfo.egressId,
        roomName,
        userId: startedBy,
        status: egressInfo.status,
        fileUrl, // Return expected URL
        startedAt: new Date().toISOString(),
        isExisting: false,
      };
    } catch (error) {
      logger.error('[LiveKit] Failed to start individual recording', {
        error: error instanceof Error ? error.message : 'Unknown error',
        roomName,
        testId,
        userId: startedBy,
      });
      throw error;
    }
  },

  /**
   * Stop recording a proctoring session
   */
  stopRecording: async (egressId: string, endedBy?: string) => {
    try {
      logger.info('[LiveKit] ===== STOP RECORDING REQUEST =====', {
        egressId,
        endedBy,
        timestamp: new Date().toISOString(),
      });

      // First check if recording exists in our database
      const recording = await livekitRepository.findRecordingById(egressId);
      if (!recording) {
        logger.error('[LiveKit] Recording not found in database when stopping', { 
          egressId,
          message: 'Recording may have been started before database tracking was implemented, or database insert failed'
        });
        
        // Still try to stop the egress in LiveKit
        try {
          logger.info('[LiveKit] Attempting to stop egress in LiveKit (not in DB)', { egressId });
          const egressInfo = await egressClient.stopEgress(egressId);
          logger.info('[LiveKit] ✅ Successfully stopped egress in LiveKit', { 
            egressId,
            status: egressInfo.status 
          });
          return {
            egressId: egressInfo.egressId,
            recordingId: egressInfo.egressId,
            status: egressInfo.status,
            stoppedAt: new Date().toISOString(),
            warning: 'Recording stopped but not found in database',
          };
        } catch (stopError: any) {
          logger.error('[LiveKit] ❌ Failed to stop egress in LiveKit', {
            egressId,
            error: stopError.message,
            stack: stopError.stack,
          });
          // If already stopped, that's okay
          if (stopError.message?.includes('cannot be stopped') || stopError.message?.includes('COMPLETE')) {
            return {
              egressId,
              recordingId: egressId,
              status: 'ALREADY_STOPPED',
              stoppedAt: new Date().toISOString(),
              warning: 'Recording was already stopped in LiveKit',
            };
          }
          throw stopError;
        }
      }

      logger.info('[LiveKit] Recording found in database', {
        egressId,
        recordingId: recording.recordingId,
        currentStatus: recording.status,
        roomName: recording.roomName,
      });

      // Check if already completed (not processing - that's a valid intermediate state)
      if (recording.status === 'COMPLETED') {
        logger.info('[LiveKit] Recording already completed in database', { 
          egressId, 
          currentStatus: recording.status 
        });
        
        return {
          egressId: recording.recordingId,
          recordingId: recording.recordingId,
          status: recording.status,
          stoppedAt: recording.endedAt?.toISOString() || new Date().toISOString(),
          alreadyStopped: true,
        };
      }

      // If status is PROCESSING, we should still try to check LiveKit status
      if (recording.status === 'PROCESSING') {
        logger.info('[LiveKit] Recording is in PROCESSING state, checking LiveKit status', { 
          egressId 
        });
      }

      // Try to stop the egress in LiveKit
      let egressInfo;
      let livekitStopped = false;
      
      try {
        logger.info('[LiveKit] Calling LiveKit stopEgress API', { egressId });
        egressInfo = await egressClient.stopEgress(egressId);
        livekitStopped = true;
        logger.info('[LiveKit] ✅ Successfully stopped egress in LiveKit', {
          egressId,
          status: egressInfo.status,
          egressInfoFull: egressInfo,
        });
      } catch (stopError: any) {
        logger.error('[LiveKit] ❌ Error calling stopEgress', {
          egressId,
          error: stopError.message,
          stack: stopError.stack,
          errorCode: stopError.code,
        });
        // Handle case where recording is already complete in LiveKit
        if (stopError.message?.includes('cannot be stopped') || 
            stopError.message?.includes('COMPLETE') ||
            stopError.message?.includes('EGRESS_COMPLETE')) {
          logger.info('[LiveKit] Recording already completed in LiveKit', { egressId });
          // Continue to update database even though LiveKit already stopped it
        } else {
          // Other errors should be thrown
          throw stopError;
        }
      }

      // Update recording status in database
      let updated;
      try {
        logger.info('[LiveKit] Attempting to update recording in database', {
          egressId,
          currentStatus: recording.status,
          targetStatus: livekitStopped ? 'PROCESSING' : 'COMPLETED',
          recordingInDb: recording.recordingId,
          endedBy,
        });

        // Build update data - only include endedBy if it's provided
        const updateData: any = {
          status: livekitStopped ? 'PROCESSING' : 'COMPLETED',
          endedAt: new Date(),
        };

        // Only add endedBy if provided (it has FK constraint to users table)
        if (endedBy) {
          updateData.endedBy = endedBy;
        }

        updated = await livekitRepository.updateRecording(egressId, updateData);

        if (!updated) {
          logger.error('[LiveKit] Recording update returned null - no rows affected', { 
            egressId,
            recordingFromDb: recording.recordingId,
            foundRecording: !!recording,
            updateData,
          });
          
          throw new Error(`Recording update affected 0 rows. Recording exists in DB with ID ${recording.recordingId} but update returned null. This may indicate a constraint violation or the recording was deleted between read and update.`);
        }

        logger.info('[LiveKit] ✅ Database updated successfully', {
          egressId,
          newStatus: updateData.status,
        });
      } catch (dbError) {
        logger.error('[LiveKit] Database update failed when stopping recording', {
          error: dbError instanceof Error ? dbError.message : 'Unknown error',
          stack: dbError instanceof Error ? dbError.stack : undefined,
          egressId,
          recordingId: recording.recordingId,
          recordingStatus: recording.status,
          recordingExists: !!recording,
          endedBy,
        });
        
        // Re-throw with more context
        throw new Error(`Failed to update recording in database: ${dbError instanceof Error ? dbError.message : 'Unknown error'}. Recording ID: ${egressId} (DB ID: ${recording.recordingId}) exists but update failed. Check if endedBy user exists in database.`);
      }

      logger.info('[LiveKit] ===== STOP RECORDING COMPLETE =====', { 
        egressId, 
        livekitStopped,
        databaseUpdated: !!updated,
        finalStatus: updated?.status,
      });

      return {
        egressId,
        recordingId: egressId,
        status: egressInfo?.status || 'COMPLETED',
        stoppedAt: new Date().toISOString(),
        alreadyCompleteInLiveKit: !livekitStopped,
      };
    } catch (error) {
      logger.error('[LiveKit] Failed to stop recording', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        egressId,
      });
      throw error;
    }
  },

  /**
   * Get list of participants in a room
   */
  getParticipants: async (roomName: string) => {
    try {
      const participants = await roomClient.listParticipants(roomName);
      return participants;
    } catch (error) {
      logger.error('[LiveKit] Failed to get participants', {
        error: error instanceof Error ? error.message : 'Unknown error',
        roomName,
      });
      throw error;
    }
  },

  /**
   * Remove participant from room
   */
  removeParticipant: async (roomName: string, identity: string) => {
    try {
      await roomClient.removeParticipant(roomName, identity);
      logger.info('[LiveKit] Participant removed', { roomName, identity });
      return { success: true };
    } catch (error) {
      logger.error('[LiveKit] Failed to remove participant', {
        error: error instanceof Error ? error.message : 'Unknown error',
        roomName,
        identity,
      });
      throw error;
    }
  },

  /**
   * Get room information
   */
  getRoomInfo: async (roomName: string) => {
    try {
      const rooms = await roomClient.listRooms([roomName]);
      return rooms.length > 0 ? rooms[0] : null;
    } catch (error) {
      logger.error('[LiveKit] Failed to get room info', {
        error: error instanceof Error ? error.message : 'Unknown error',
        roomName,
      });
      throw error;
    }
  },

  /**
   * End session and update database
   */
  endSession: async (sessionId: string) => {
    try {
      const session = await livekitRepository.findBySessionId(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      await livekitRepository.updateSession(sessionId, {
        status: 'ENDED',
        endedAt: new Date(),
      });

      logger.info('[LiveKit] Session ended', { sessionId });
      return { success: true, sessionId };
    } catch (error) {
      logger.error('[LiveKit] Failed to end session', {
        error: error instanceof Error ? error.message : 'Unknown error',
        sessionId,
      });
      throw error;
    }
  },

  /**
   * Handle LiveKit webhook - Main dispatcher for different event types
   * Supports scalable event handling architecture
   */
  handleWebhook: async (webhookData: any) => {
    const eventType = webhookData?.event;

    // Log the event being processed
    logger.info('[LiveKit] Processing webhook event', { eventType });

    // Route to specific handler based on event type
    switch (eventType) {
      case 'egress_ended':
        return await livekitService.handleEgressEnded(webhookData);
      
      case 'egress_updated':
        // Optionally handle egress updates (e.g., progress)
        logger.info('[LiveKit] Egress updated event - ignoring', {
          egressId: webhookData?.egressInfo?.egressId,
          status: webhookData?.egressInfo?.status,
        });
        return { handled: false, reason: 'Event type not processed' };
      
      case 'participant_left':
      case 'participant_joined':
      case 'room_started':
      case 'room_finished':
        // Room and participant events - ignore for now
        logger.debug('[LiveKit] Room/participant event - ignoring', { eventType });
        return { handled: false, reason: 'Event type not processed' };
      
      default:
        logger.warn('[LiveKit] Unknown event type', { eventType });
        return { handled: false, reason: 'Unknown event type' };
    }
  },

  /**
   * Handle egress_ended webhook event
   * Updates recording status and metadata when LiveKit finishes processing
   */
  handleEgressEnded: async (webhookData: any) => {
    try {
      const { egressInfo } = webhookData;
      const egressId = egressInfo?.egressId;
      const status = egressInfo?.status;

      if (!egressId) {
        throw new Error('Missing egressId in webhook data');
      }

      const recording = await livekitRepository.findRecordingById(egressId);
      if (!recording) {
        logger.warn('[LiveKit] Recording not found for webhook', { egressId });
        return { handled: false, reason: 'Recording not found' };
      }

      // Extract metadata
      const metadata = recording.metadata as any;
      const s3Key = metadata?.s3Key || '';

      // Extract file info from egress
      const duration = egressInfo?.file?.duration;
      const fileSize = egressInfo?.file?.size;

      // Only update if we have data to set
      const updateData: any = {};
      
      if (duration) {
        updateData.duration = Math.floor(duration / 1000); // Convert ms to seconds
      }
      
      if (fileSize) {
        updateData.fileSize = fileSize;
      }

      // Check egress status
      if (status === 'EGRESS_COMPLETE') {
        updateData.status = 'COMPLETED';
        updateData.fileUrl = `${PUBLIC_URL_BASE}/${s3Key}`;
      } else if (status === 'EGRESS_FAILED') {
        updateData.status = 'FAILED';
      }

      // Only update if we have fields to update
      if (Object.keys(updateData).length > 0) {
        await livekitRepository.updateRecording(egressId, updateData);
      }

      logger.info('[LiveKit] Egress ended - processed successfully', { 
        egressId, 
        status,
        duration: updateData.duration,
        fileSize: updateData.fileSize,
      });

      return { handled: true, egressId, status };
    } catch (error) {
      logger.error('[LiveKit] Egress ended processing failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  },

  /**
   * @deprecated Use handleWebhook instead
   */
  handleEgressWebhook: async (webhookData: any) => {
    return await livekitService.handleWebhook(webhookData);
  },

  /**
   * Get recording details
   */
  getRecording: async (recordingId: string) => {
    return await livekitRepository.findRecordingById(recordingId);
  },

  /**
   * List recordings for a test
   */
  listRecordings: async (testId: string) => {
    return await livekitRepository.listRecordingsByTest(testId);
  },

  /**
   * Get recordings for a specific user in a test
   */
  getUserRecordings: async (userId: string, testId: string) => {
    const recordings = await livekitRepository.listRecordingsByTest(testId);
    return recordings.filter(r => r.startedBy === userId);
  },

  /**
   * Get active recording for a room (if any)
   */
  getActiveRecording: async (roomName: string) => {
    return await livekitRepository.findActiveRecordingByRoom(roomName);
  },

  /**
   * Check recording status and sync with LiveKit
   * Useful for recovery after disconnections
   */
  syncRecordingStatus: async (recordingId: string) => {
    try {
      const recording = await livekitRepository.findRecordingById(recordingId);
      if (!recording) {
        throw new Error('Recording not found');
      }

      // Get current status from LiveKit
      // Note: LiveKit SDK doesn't have a direct "get egress" method, 
      // so we rely on webhooks for status updates
      // This method mainly checks our DB status
      
      logger.info('[LiveKit] Recording status synced', { 
        recordingId, 
        status: recording.status 
      });

      return recording;
    } catch (error) {
      logger.error('[LiveKit] Failed to sync recording status', {
        error: error instanceof Error ? error.message : 'Unknown error',
        recordingId,
      });
      throw error;
    }
  },

  /**
   * Delete recording from both database and DO Spaces
   */
  deleteRecording: async (recordingId: string) => {
    const recording = await livekitRepository.findRecordingById(recordingId);
    if (!recording) {
      throw new Error('Recording not found');
    }

    // Delete from S3 if file exists
    if (recording.fileUrl) {
      try {
        const metadata = recording.metadata as any;
        const s3Key = metadata?.s3Key;
        
        if (s3Key) {
          await s3Client.send(
            new DeleteObjectCommand({
              Bucket: BUCKET_NAME,
              Key: s3Key,
            })
          );
          logger.info('[LiveKit] Recording deleted from S3', { s3Key });
        }
      } catch (error) {
        logger.error('[LiveKit] Failed to delete from S3', {
          error: error instanceof Error ? error.message : 'Unknown error',
          recordingId,
        });
        // Continue with database deletion even if S3 deletion fails
      }
    }
    
    await livekitRepository.deleteRecording(recordingId);
    logger.info('[LiveKit] Recording deleted', { recordingId });
    return { success: true };
  },
};
