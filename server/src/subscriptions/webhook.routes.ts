/**
 * Webhook Routes
 * API endpoints for payment provider webhooks
 */
import { Router } from 'express';
import { webhookController } from './webhook.controller';

const router = Router();

/**
 * @route   POST /api/webhooks/razorpay
 * @desc    Handle Razorpay webhook events
 * @access  Public (verified by signature)
 */
router.post('/razorpay', webhookController.handleRazorpayWebhook);

/**
 * @route   GET /api/webhooks/health
 * @desc    Health check for webhook endpoint
 * @access  Public
 */
router.get('/health', webhookController.healthCheck);

export default router;
