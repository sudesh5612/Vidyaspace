// src/livekit/livekit.controller.ts
import { Request, Response } from 'express';
import { WebhookReceiver } from 'livekit-server-sdk';
import { livekitService } from './livekit.service';
import { sendSuccess, sendError } from '../utils/apiResponse';
import logger from '../config/logger';
import { config } from '../config/env';

/**
 * Generate LiveKit access token for proctoring session
 * POST /api/livekit/token
 */
const generateToken = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const clerkUserId = req.clerkUserId;

    if (!userId || !clerkUserId) {
      return sendError(res, 'Unauthorized', 401);
    }

    const { userName, role, testId, metadata } = req.body;
    const organizationId = req.activeOrganization?.id;

    // Validate required fields
    if (!userName || !role || !testId) {
      return sendError(res, 'Missing required fields: userName, role, testId', 400);
    }

    if (!organizationId) {
      return sendError(res, 'No active organization found', 400);
    }

    // Validate role
    const validRoles = ['student', 'proctor', 'admin'];
    if (!validRoles.includes(role)) {
      return sendError(res, `Invalid role. Must be one of: ${validRoles.join(', ')}`, 400);
    }

    const data = await livekitService.generateToken({
      userId,
      userName,
      role,
      testId,
      organizationId,
      metadata,
    });

    sendSuccess(res, data, 'LiveKit token generated successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Token generation error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });
    sendError(res, 'Failed to generate LiveKit token', 500);
  }
};

/**
 * Start recording a proctoring session
 * POST /api/livekit/recording/start
 */
const startRecording = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { roomName, testId, participantIdentity } = req.body;
    const organizationId = req.activeOrganization?.id;

    if (!userId) {
      return sendError(res, 'Unauthorized', 401);
    }

    if (!roomName || !testId || !participantIdentity) {
      return sendError(res, 'Missing required fields: roomName, testId, participantIdentity', 400);
    }

    if (!organizationId) {
      return sendError(res, 'No active organization found', 400);
    }

    const data = await livekitService.startRecording({
      roomName,
      testId,
      organizationId,
      startedBy: userId,
      participantIdentity,
    });

    sendSuccess(res, data, 'Recording started successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Start recording error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to start recording', 500);
  }
};

/**
 * Stop recording a proctoring session
 * POST /api/livekit/recording/stop
 */
const stopRecording = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { egressId } = req.body;

    if (!egressId) {
      return sendError(res, 'Missing required field: egressId', 400);
    }

    const data = await livekitService.stopRecording(egressId, userId);

    sendSuccess(res, data, 'Recording stopped successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Stop recording error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to stop recording', 500);
  }
};

/**
 * Get participants in a room
 * GET /api/livekit/room/:roomName/participants
 */
const getParticipants = async (req: Request, res: Response) => {
  try {
    const { roomName } = req.params;

    if (!roomName) {
      return sendError(res, 'Missing required parameter: roomName', 400);
    }

    const participants = await livekitService.getParticipants(roomName);

    sendSuccess(res, { participants }, 'Participants retrieved successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Get participants error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to get participants', 500);
  }
};

/**
 * Remove participant from room
 * DELETE /api/livekit/room/:roomName/participant/:identity
 */
const removeParticipant = async (req: Request, res: Response) => {
  try {
    const { roomName, identity } = req.params;

    if (!roomName || !identity) {
      return sendError(res, 'Missing required parameters: roomName, identity', 400);
    }

    const result = await livekitService.removeParticipant(roomName, identity);

    sendSuccess(res, result, 'Participant removed successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Remove participant error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to remove participant', 500);
  }
};

/**
 * Get room information
 * GET /api/livekit/room/:roomName
 */
const getRoomInfo = async (req: Request, res: Response) => {
  try {
    const { roomName } = req.params;

    if (!roomName) {
      return sendError(res, 'Missing required parameter: roomName', 400);
    }

    const room = await livekitService.getRoomInfo(roomName);

    if (!room) {
      return sendError(res, 'Room not found', 404);
    }

    sendSuccess(res, { room }, 'Room information retrieved successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Get room info error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to get room information', 500);
  }
};

/**
 * End proctoring session
 * POST /api/livekit/session/:sessionId/end
 */
const endSession = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return sendError(res, 'Missing required parameter: sessionId', 400);
    }

    const result = await livekitService.endSession(sessionId);

    sendSuccess(res, result, 'Session ended successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] End session error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to end session', 500);
  }
};

/**
 * Handle LiveKit egress webhook
 * POST /api/livekit/webhook/egress
 */
const handleEgressWebhook = async (req: Request, res: Response) => {
  try {
    // Get the raw body as string (sent by the express.raw() middleware)
    const rawBody = req.body instanceof Buffer 
      ? req.body.toString('utf-8') 
      : (req.body !== undefined ? JSON.stringify(req.body) : '{}');
    
    // Parse the body for processing
    const parsedBody = typeof req.body === 'string' ? JSON.parse(req.body) : 
                       req.body instanceof Buffer ? JSON.parse(req.body.toString('utf-8')) : 
                       req.body || {};

    // Log webhook receipt for debugging
    logger.info('[LiveKit Webhook] ===== WEBHOOK RECEIVED =====', {
      timestamp: new Date().toISOString(),
      headers: {
        authorization: req.headers.authorization ? 'present' : 'missing',
        contentType: req.headers['content-type'],
        userAgent: req.headers['user-agent'],
      },
      event: parsedBody?.event,
      bodyType: req.body instanceof Buffer ? 'Buffer' : typeof req.body,
      rawBodyLength: rawBody?.length || 0,
    });

    // Verify webhook signature to ensure it's from LiveKit
    const receiver = new WebhookReceiver(
      config.livekit.apiKey,
      config.livekit.apiSecret
    );

    // Get authorization header for signature verification
    const authHeader = req.headers.authorization || '';
    
    try {
      // Verify and decode the webhook event using the raw body
      const event = await receiver.receive(rawBody, authHeader);
      
      logger.info('[LiveKit Webhook] ✅ Signature verified successfully', {
        event: event.event,
        egressId: event.egressInfo?.egressId,
        status: event.egressInfo?.status,
        roomName: event.egressInfo?.roomName,
      });

      // Process the verified webhook with parsed body
      await livekitService.handleWebhook(parsedBody);
      
      logger.info('[LiveKit Webhook] ✅ Webhook processed successfully');
      res.status(200).json({ success: true });
    } catch (verifyError) {
      logger.error('[LiveKit Webhook] ❌ Signature verification failed', {
        error: verifyError instanceof Error ? verifyError.message : 'Unknown error',
        stack: verifyError instanceof Error ? verifyError.stack : undefined,
        authHeader: authHeader ? 'present' : 'missing',
        authHeaderPreview: authHeader ? authHeader.substring(0, 20) + '...' : 'none',
        bodyLength: rawBody?.length || 0,
        bodyPreview: rawBody?.substring(0, 100) || '',
      });
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid webhook signature' 
      });
    }
  } catch (error) {
    logger.error('[LiveKit Webhook] ❌ Webhook processing error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });
    res.status(500).json({ success: false });
  }
};

/**
 * Get recording details
 * GET /api/livekit/recording/:recordingId
 */
const getRecording = async (req: Request, res: Response) => {
  try {
    const { recordingId } = req.params;

    if (!recordingId) {
      return sendError(res, 'Missing required parameter: recordingId', 400);
    }

    const recording = await livekitService.getRecording(recordingId);

    if (!recording) {
      return sendError(res, 'Recording not found', 404);
    }

    sendSuccess(res, { recording }, 'Recording retrieved successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Get recording error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to get recording', 500);
  }
};

/**
 * Get active recording for a room
 * GET /api/livekit/room/:roomName/recording
 */
const getActiveRecording = async (req: Request, res: Response) => {
  try {
    const { roomName } = req.params;

    if (!roomName) {
      return sendError(res, 'Missing required parameter: roomName', 400);
    }

    const recording = await livekitService.getActiveRecording(roomName);

    if (!recording) {
      return sendSuccess(res, { recording: null, isRecording: false }, 'No active recording');
    }

    sendSuccess(res, { recording, isRecording: true }, 'Active recording found');
  } catch (error) {
    logger.error('[LiveKit Controller] Get active recording error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to get active recording', 500);
  }
};

/**
 * List recordings for a test
 * GET /api/livekit/test/:testId/recordings
 */
const listRecordings = async (req: Request, res: Response) => {
  try {
    const { testId } = req.params;

    if (!testId) {
      return sendError(res, 'Missing required parameter: testId', 400);
    }

    const recordings = await livekitService.listRecordings(testId);

    sendSuccess(res, { recordings }, 'Recordings retrieved successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] List recordings error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to list recordings', 500);
  }
};

/**
 * Delete recording
 * DELETE /api/livekit/recording/:recordingId
 */
const deleteRecording = async (req: Request, res: Response) => {
  try {
    const { recordingId } = req.params;

    if (!recordingId) {
      return sendError(res, 'Missing required parameter: recordingId', 400);
    }

    const result = await livekitService.deleteRecording(recordingId);

    sendSuccess(res, result, 'Recording deleted successfully');
  } catch (error) {
    logger.error('[LiveKit Controller] Delete recording error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendError(res, 'Failed to delete recording', 500);
  }
};

export const livekitController = {
  generateToken,
  startRecording,
  stopRecording,
  getParticipants,
  removeParticipant,
  getRoomInfo,
  endSession,
  handleEgressWebhook,
  getRecording,
  getActiveRecording,
  listRecordings,
  deleteRecording,
};
