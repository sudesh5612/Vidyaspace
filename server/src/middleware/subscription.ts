/**
 * Subscription Middleware
 * Access control middleware for subscription-based features
 */
import { Request, Response, NextFunction } from 'express';
import { subscriptionService } from '../subscriptions/subscriptions.service';
import logger from '../config/logger';
import type { EntitlementValue } from '../types/subscription.types';

/**
 * Middleware to check if user has an active subscription
 */
export const requireActiveSubscription = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const subscriptionState = await subscriptionService.getUserSubscriptionState(userId);

    if (
      subscriptionState.state === 'free' ||
      subscriptionState.state === 'blocked' ||
      subscriptionState.state === 'canceled'
    ) {
      res.status(403).json({
        error: 'Active subscription required',
        subscriptionState,
        requiresUpgrade: true,
      });
      return;
    }

    // Attach subscription state to request for use in handlers
    (req as any).subscriptionState = subscriptionState;
    next();
  } catch (error) {
    logger.error('Error in requireActiveSubscription middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Middleware to check specific feature entitlement
 */
export const requireFeature = (
  feature: string,
  requiredEntitlement?: EntitlementValue
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const accessResult = await subscriptionService.checkAccess(
        userId,
        feature,
        requiredEntitlement
      );

      if (!accessResult.hasAccess) {
        res.status(403).json({
          error: accessResult.reason || 'Access denied',
          feature,
          subscriptionState: accessResult.subscriptionState,
          requiresUpgrade: accessResult.requiresUpgrade,
        });
        return;
      }

      // Attach subscription state to request
      (req as any).subscriptionState = accessResult.subscriptionState;
      next();
    } catch (error) {
      logger.error(`Error in requireFeature middleware (${feature}):`, error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};

/**
 * Middleware to check Pro subscription (trial, active, or past_due)
 */
export const requireProSubscription = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const subscriptionState = await subscriptionService.getUserSubscriptionState(userId);
    const hasProAccess = ['trial', 'active', 'past_due'].includes(
      subscriptionState.state
    );

    if (!hasProAccess) {
      res.status(403).json({
        error: 'Pro subscription required',
        subscriptionState,
        requiresUpgrade: true,
      });
      return;
    }

    (req as any).subscriptionState = subscriptionState;
    next();
  } catch (error) {
    logger.error('Error in requireProSubscription middleware:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Middleware to check content access (tests/courses with enableFreeTier)
 * This should be called after loading the content and checking its enableFreeTier flag
 */
export const checkContentAccess = (contentType: 'test' | 'course') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      // Expect content to be attached to request by previous middleware
      const content = (req as any)[contentType];
      if (!content) {
        res.status(404).json({ error: `${contentType} not found` });
        return;
      }

      const enableFreeTier = content.enableFreeTier || false;
      const requiresPro = contentType === 'test'
        ? content.proctoringRequired || false
        : content.hasLiveClasses || false;

      const accessResult = await subscriptionService.checkContentAccess(
        userId,
        contentType,
        enableFreeTier,
        requiresPro
      );

      if (!accessResult.hasAccess) {
        res.status(403).json({
          error: accessResult.reason || 'Access denied',
          contentType,
          subscriptionState: accessResult.subscriptionState,
          requiresUpgrade: accessResult.requiresUpgrade,
        });
        return;
      }

      (req as any).subscriptionState = accessResult.subscriptionState;
      next();
    } catch (error) {
      logger.error(`Error in checkContentAccess middleware (${contentType}):`, error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};

/**
 * Middleware to attach subscription state to request (without blocking)
 * Useful for optional subscription checks
 */
export const attachSubscriptionState = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.auth?.userId;
    if (userId) {
      const subscriptionState = await subscriptionService.getUserSubscriptionState(userId);
      (req as any).subscriptionState = subscriptionState;
    }
    next();
  } catch (error) {
    logger.error('Error in attachSubscriptionState middleware:', error);
    // Don't block request on error, just proceed
    next();
  }
};

/**
 * Middleware to check usage limits
 */
export const checkUsageLimit = (featureKey: string, limit: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const subscriptionState = await subscriptionService.getUserSubscriptionState(userId);
      const featureEntitlement = subscriptionState.entitlements[featureKey];

      // Check if feature has a limit
      if (featureEntitlement?.limit !== undefined) {
        const userLimit = featureEntitlement.limit;
        
        if (userLimit < limit) {
          res.status(403).json({
            error: `You have reached your ${featureKey} limit (${userLimit}). Upgrade for more.`,
            feature: featureKey,
            currentLimit: userLimit,
            requestedLimit: limit,
            subscriptionState,
            requiresUpgrade: true,
          });
          return;
        }
      }

      (req as any).subscriptionState = subscriptionState;
      next();
    } catch (error) {
      logger.error(`Error in checkUsageLimit middleware (${featureKey}):`, error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};
