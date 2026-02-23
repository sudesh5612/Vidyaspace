import { Request, Response, NextFunction } from 'express';
import { getAuth, SessionAuthObject } from '@clerk/express';
import { userSyncService } from '../services/userSync.service';
import logger from '../config/logger';

/**
 * Extend Express Request type
 */
declare global {
  namespace Express {
    interface Request {
      user?: any; // User from database
      clerkUserId?: string; // Clerk user ID
      activeOrganization?: any | null; // Active organization, may be null
    }
  }
}

/**
 * Middleware to sync Clerk user with database
 */
export const syncUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = getAuth(req);
    const clerkUserId = (auth as SessionAuthObject).userId;

    if (!clerkUserId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized - you need to sign in',
      });
      return;
    }

    const user = await userSyncService.ensureUserInDatabase(clerkUserId);

    req.user = user;
    req.clerkUserId = clerkUserId;

    next();
  } catch (error) {
    logger.error('[UserSync Middleware] Error syncing user', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    res.status(500).json({
      success: false,
      message: 'Failed to sync user data',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Middleware to sync user and get active organization
 * Now fully resilient — never returns 400
 */
export const syncUserWithOrg = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = getAuth(req);
    const clerkUserId = (auth as SessionAuthObject).userId;

    if (!clerkUserId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized - No Clerk user ID found',
      });
      return;
    }

    // Ensure user exists in DB
    const user = await userSyncService.ensureUserInDatabase(clerkUserId);

    // Get active organization, may return null
    const activeOrg = (await userSyncService.getUserActiveOrganization(user.id)) || null;

    // Attach data to request safely
    req.user = user;
    req.clerkUserId = clerkUserId;
    req.activeOrganization = activeOrg;

    next();
  } catch (error) {
    logger.error('[UserSync Middleware] Error syncing user with org', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    res.status(500).json({
      success: false,
      message: 'Failed to sync user data. Please try again.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return;
  }
};

