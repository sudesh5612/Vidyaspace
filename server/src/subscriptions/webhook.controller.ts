/**
 * Webhook Controller
 * Handles payment provider webhook events with signature verification
 */
import { Request, Response } from 'express';
import { subscriptionService } from './subscriptions.service';
import { verifyWebhookSignature } from '../config/razorpay';
import logger from '../config/logger';
import asyncHandler from 'express-async-handler';
import type { RazorpayWebhookEvent } from '../types/subscription.types';

export class WebhookController {
  /**
   * POST /api/webhooks/razorpay
   * Handle Razorpay webhook events
   */
  handleRazorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Get signature from header
      const signature = req.headers['x-razorpay-signature'] as string;
      if (!signature) {
        logger.warn('Webhook received without signature');
        res.status(400).json({ error: 'Missing signature' });
        return;
      }

      // Get raw body for signature verification
      // Note: This requires the raw body to be preserved
      const rawBody = (req as any).rawBody || JSON.stringify(req.body);

      // Verify signature
      const isValid = verifyWebhookSignature(rawBody, signature);
      if (!isValid) {
        logger.warn('Invalid webhook signature');
        res.status(401).json({ error: 'Invalid signature' });
        return;
      }

      // Parse webhook event
      const event: RazorpayWebhookEvent = req.body;
      logger.info(`Received Razorpay webhook: ${event.event}`);

      // Process webhook asynchronously (don't block response)
      setImmediate(async () => {
        try {
          await subscriptionService.processWebhook(event);
        } catch (error) {
          logger.error('Error processing webhook in background:', error);
        }
      });

      // Respond immediately to acknowledge receipt
      res.status(200).json({ received: true });
    } catch (error) {
      logger.error('Error handling Razorpay webhook:', error);
      // Still return 200 to prevent retry storms
      res.status(200).json({ received: false });
    }
  });

  /**
   * GET /api/webhooks/health
   * Health check for webhook endpoint
   */
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'webhook-handler' });
  });
}

export const webhookController = new WebhookController();
