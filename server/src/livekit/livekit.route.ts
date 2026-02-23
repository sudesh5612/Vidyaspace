// src/livekit/livekit.route.ts
import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { livekitController } from './livekit.controller';
import express from 'express';

const router = Router();

// Webhook endpoint - No auth required (LiveKit calls this)
// IMPORTANT: Use raw body parser for webhook signature verification
/**
 * POST /api/livekit/webhook/egress
 * Webhook for LiveKit egress completion
 */
router.post(
  '/webhook/egress',
  express.raw({ type: ['application/json', 'application/webhook+json'] }), // Get raw body for signature verification
  livekitController.handleEgressWebhook
);

// Apply authentication and user sync middleware for protected routes
router.use(requireAuth());
router.use(syncUserWithOrg);

/**
 * LiveKit Routes for Proctoring Sessions
 * Feature-based structure: Routes → Controller → Service → Repository
 */

// Token generation
/**
 * POST /api/livekit/token
 * Generate LiveKit access token for joining a proctoring session
 * Body: { userName, role: 'student'|'proctor'|'admin', testId, metadata? }
 */
router.post('/token', livekitController.generateToken);

// Recording management
/**
 * POST /api/livekit/recording/start
 * Start recording a proctoring session
 * Body: { roomName, testId }
 */
router.post('/recording/start', livekitController.startRecording);

/**
 * POST /api/livekit/recording/stop
 * Stop recording a proctoring session
 * Body: { egressId }
 */
router.post('/recording/stop', livekitController.stopRecording);

// Room management
/**
 * GET /api/livekit/room/:roomName
 * Get information about a room
 */
router.get('/room/:roomName', livekitController.getRoomInfo);

/**
 * GET /api/livekit/room/:roomName/participants
 * Get list of participants in a room
 */
router.get('/room/:roomName/participants', livekitController.getParticipants);

/**
 * DELETE /api/livekit/room/:roomName/participant/:identity
 * Remove a participant from a room
 */
router.delete('/room/:roomName/participant/:identity', livekitController.removeParticipant);

// Session management
/**
 * POST /api/livekit/session/:sessionId/end
 * End a proctoring session
 */
router.post('/session/:sessionId/end', livekitController.endSession);

// Recording endpoints
/**
 * GET /api/livekit/recording/:recordingId
 * Get recording details
 */
router.get('/recording/:recordingId', livekitController.getRecording);

/**
 * GET /api/livekit/room/:roomName/recording
 * Get active recording for a room (if any)
 */
router.get('/room/:roomName/recording', livekitController.getActiveRecording);

/**
 * GET /api/livekit/test/:testId/recordings
 * List all recordings for a test
 */
router.get('/test/:testId/recordings', livekitController.listRecordings);

/**
 * DELETE /api/livekit/recording/:recordingId
 * Delete a recording
 */
router.delete('/recording/:recordingId', livekitController.deleteRecording);

export default router;
