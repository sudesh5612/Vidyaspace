/**
 * Subscription Controller
 * Handles subscription-related HTTP requests
 */
import { Request, Response, NextFunction } from 'express';
import { subscriptionService } from './subscriptions.service';
import logger from '../config/logger';
import asyncHandler from 'express-async-handler';
import {
  sendSuccess,
  sendCreated,
  sendBadRequest,
  sendUnauthorized,
} from '../utils/apiResponse';

export class SubscriptionController {
  /**
   * GET /api/subscriptions/me
   * Get current user's subscription state
   */
  getMySubscription = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const subscriptionState = await subscriptionService.getUserSubscriptionState(userId);
    sendSuccess(res, subscriptionState, 'Subscription state retrieved successfully');
  });

  /**
   * GET /api/subscriptions/plans
   * Get all available subscription plans with prices
   */
  getPlans = asyncHandler(async (req: Request, res: Response) => {
    const plans = await subscriptionService.getAvailablePlans();
    sendSuccess(res, { plans }, 'Subscription plans retrieved successfully');
  });

  /**
   * POST /api/subscriptions
   * Create a new subscription
   */
  createSubscription = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const { priceId, metadata } = req.body;
    if (!priceId) {
      sendBadRequest(res, 'priceId is required', 'MISSING_PRICE_ID');
      return;
    }

    // Get user info from request (assumes user sync middleware)
    const customerEmail = req.body.email || (req as any).user?.email;
    const customerName = req.body.name || (req as any).user?.name || "User";

    const subscription = await subscriptionService.createSubscription({
      userId,
      priceId,
      customerEmail,
      customerName,
      metadata,
    });

    sendCreated(res, subscription, 'Subscription created successfully');
  });

  /**
   * POST /api/subscriptions/cancel
   * Cancel current subscription
   */
  cancelSubscription = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const { cancelAtPeriodEnd = true } = req.body;

    const subscription = await subscriptionService.cancelSubscription(
      userId,
      cancelAtPeriodEnd
    );

    const message = cancelAtPeriodEnd
      ? 'Subscription will be canceled at the end of the billing period'
      : 'Subscription canceled immediately';

    sendSuccess(res, { subscription }, message);
  });

  /**
   * POST /api/subscriptions/reactivate
   * Reactivate a canceled subscription
   */
  reactivateSubscription = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const subscription = await subscriptionService.reactivateSubscription(userId);

    sendSuccess(res, { subscription }, 'Subscription reactivated successfully');
  });

  /**
   * GET /api/subscriptions/invoices
   * Get user's invoices
   */
  getInvoices = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.auth?.userId;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const limit = parseInt(req.query.limit as string) || 10;
    const invoices = await subscriptionService.getUserInvoices(userId, limit);

    sendSuccess(res, { invoices }, 'Invoices retrieved successfully');
  });

  /**
   * POST /api/subscriptions/check-access
   * Check access to a specific feature
   */
  checkAccess = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.auth?.userId;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const { feature, requiredEntitlement } = req.body;
    if (!feature) {
      sendBadRequest(res, 'feature is required', 'MISSING_FEATURE');
      return;
    }

    const accessResult = await subscriptionService.checkAccess(
      userId,
      feature,
      requiredEntitlement
    );

    sendSuccess(res, accessResult, 'Access check completed');
  });

  /**
   * POST /api/subscriptions/check-content-access
   * Check access to specific content (test/course)
   */
  checkContentAccess = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      sendUnauthorized(res);
      return;
    }

    const { contentType, enableFreeTier, requiresPro } = req.body;
    if (!contentType || typeof enableFreeTier !== 'boolean') {
      sendBadRequest(
        res,
        'contentType and enableFreeTier are required',
        'MISSING_REQUIRED_FIELDS'
      );
      return;
    }

    const accessResult = await subscriptionService.checkContentAccess(
      userId,
      contentType,
      enableFreeTier,
      requiresPro
    );

    sendSuccess(res, accessResult, 'Content access check completed');
  });
}

export const subscriptionController = new SubscriptionController();
