import { userSyncRepository } from './userSync.repository';
import { clerkClient } from '@clerk/express';
import logger from '../config/logger';
import db from '../config/database';
import { userOrganizations } from '../db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * User Sync Service
 * Handles synchronization of Clerk users with local database
 */

const DEFAULT_ORG_SLUG = process.env.DEFAULT_ORG_SLUG || 'cbeestestplatform';
const DEFAULT_ORG_NAME = process.env.DEFAULT_ORG_NAME || 'CBEES Test Platform';

/**
 * Ensure user exists in database
 * If not, fetch from Clerk and create with default organization
 */
export const ensureUserInDatabase = async (clerkUserId: string) => {
  try {
    // Check if user exists in database
    const existingUser = await userSyncRepository.findUserByClerkId(clerkUserId);

    if (existingUser) {
      return existingUser;
    }

    logger.info('[UserSync] New user detected, creating user and assigning to default org', {
      clerkUserId,
    });

    // Fetch user data from Clerk
    const clerkUser = await clerkClient.users.getUser(clerkUserId);

    // Create user with default organization assignment
    const result = await userSyncRepository.createUserWithDefaultOrg(
      {
        clerkId: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        firstName: clerkUser.firstName || '',
        lastName: clerkUser.lastName || '',
        role: 'STUDENT', // Default role
      },
      DEFAULT_ORG_SLUG,
      DEFAULT_ORG_NAME
    );

    logger.info('[UserSync] User created and assigned to default org', {
      userId: result.user.id,
      email: result.user.email,
      orgId: result.organization.id,
      orgName: result.organization.name,
    });

    return result.user;
  } catch (error) {
    logger.error('[UserSync] Error ensuring user in database', {
      clerkUserId,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
};

/**
 * Get user's active organization
 */
export const getUserActiveOrganization = async (userId: string) => {
  try {
    // Find active organization membership
    const activeMembership = await db.query.userOrganizations.findFirst({
      where: and(
        eq(userOrganizations.userId, userId),
        eq(userOrganizations.isActive, true)
      ),
      with: {
        organization: true,
      },
    });

    return activeMembership?.organization || null;
  } catch (error) {
    logger.error('[UserSync] Error getting user active organization', {
      userId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return null;
  }
};

export const userSyncService = {
  ensureUserInDatabase,
  getUserActiveOrganization,
};
