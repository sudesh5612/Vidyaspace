import { Request, Response } from 'express';
import { organizationsService } from './organizations.service';
import {
  sendSuccess,
  sendCreated,
  sendNotFound,
  sendBadRequest,
  sendForbidden,
  sendInternalError,
} from '../utils/apiResponse';
import logger from '../config/logger';

/**
 * Organizations Controller
 * Handles organization-related HTTP requests
 */

/**
 * Create new organization
 */
export const createOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const { name, slug, description } = req.body;

    if (!name || !slug) {
      sendBadRequest(res, 'Organization name and slug are required', 'MISSING_FIELDS');
      return;
    }

    const organization = await organizationsService.createOrganization(
      user.id,
      user.role,
      { name, slug, description }
    );

    sendCreated(res, { organization }, 'Organization created successfully');
  } catch (error) {
    logger.error('Error creating organization', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
    });

    if (error instanceof Error) {
      if (error.message === 'ACCESS_DENIED') {
        sendForbidden(res, 'Access denied. Only Super Admins, Organization Admins, and Teachers can create organizations', 'ACCESS_DENIED');
        return;
      }
      if (error.message === 'SLUG_TAKEN') {
        sendBadRequest(res, 'Organization slug is already taken. Please choose a different one', 'SLUG_TAKEN');
        return;
      }
    }

    sendInternalError(res, 'Failed to create organization', 'CREATE_ORG_ERROR');
  }
};

/**
 * Get all organizations for current user
 */
export const getUserOrganizations = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const organizations = await organizationsService.getUserOrganizations(user.id);

    sendSuccess(res, { organizations }, 'Organizations retrieved successfully');
  } catch (error) {
    logger.error('Error fetching user organizations', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
    });
    sendInternalError(res, 'Failed to fetch organizations', 'FETCH_ORGS_ERROR');
  }
};

/**
 * Update organization
 */
export const updateOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const { orgId } = req.params;
    const { name, slug, description } = req.body;

    if (!name || !slug) {
      sendBadRequest(res, 'Organization name and slug are required', 'MISSING_FIELDS');
      return;
    }

    const organization = await organizationsService.updateOrganization(
      user.id,
      orgId,
      { name, slug, description }
    );

    sendSuccess(res, { organization }, 'Organization updated successfully');
  } catch (error) {
    logger.error('Error updating organization', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
      orgId: req.params.orgId,
    });

    if (error instanceof Error) {
      if (error.message === 'ORG_NOT_FOUND') {
        sendNotFound(res, 'Organization not found or access denied', 'ORG_NOT_FOUND');
        return;
      }
      if (error.message === 'ACCESS_DENIED') {
        sendForbidden(res, 'You do not have permission to edit this organization', 'ACCESS_DENIED');
        return;
      }
      if (error.message === 'SLUG_TAKEN') {
        sendBadRequest(res, 'Organization slug is already taken', 'SLUG_TAKEN');
        return;
      }
    }

    sendInternalError(res, 'Failed to update organization', 'UPDATE_ORG_ERROR');
  }
};

/**
 * Set active organization
 */
export const setActiveOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const { organizationId } = req.body;

    if (!organizationId) {
      sendBadRequest(res, 'Organization ID is required', 'MISSING_FIELDS');
      return;
    }

    const result = await organizationsService.setActiveOrganization(user.id, organizationId);

    sendSuccess(res, result, 'Active organization set successfully');
  } catch (error) {
    logger.error('Error setting active organization', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
      organizationId: req.body.organizationId,
    });

    if (error instanceof Error && error.message === 'NOT_MEMBER') {
      sendForbidden(res, 'You are not a member of this organization', 'NOT_MEMBER');
      return;
    }

    sendInternalError(res, 'Failed to set active organization', 'SET_ACTIVE_ORG_ERROR');
  }
};

/**
 * Get user profile with active organization
 */
export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const profile = await organizationsService.getUserProfile(user.id, user);

    sendSuccess(res, { user: profile }, 'Profile retrieved successfully');
  } catch (error) {
    logger.error('Error fetching user profile', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
    });
    sendInternalError(res, 'Failed to fetch profile', 'FETCH_PROFILE_ERROR');
  }
};

export const organizationsController = {
  createOrganization,
  getUserOrganizations,
  updateOrganization,
  setActiveOrganization,
  getUserProfile,
};
