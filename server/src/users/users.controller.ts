import { Request, Response } from 'express';
import { userService } from './users.service';
import { getAuth, SessionAuthObject } from '@clerk/express';
import {
  sendSuccess,
  sendCreated,
  sendNotFound,
  sendBadRequest,
  sendInternalError,
  sendSuccessWithPagination,
} from '../utils/apiResponse';
import logger from '../config/logger';

/**
 * Get user by Clerk ID
 */
export const getUserByClerkId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { clerkId } = req.params;
    const user = await userService.getUserByClerkId(clerkId);

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    sendSuccess(res, user, 'User retrieved successfully');
  } catch (error) {
    logger.error('Error fetching user by Clerk ID', {
      error: error instanceof Error ? error.message : 'Unknown error',
      clerkId: req.params.clerkId,
    });
    sendInternalError(res, 'Failed to fetch user', 'FETCH_USER_ERROR');
  }
};

/**
 * Get user profile (from authenticated request)
 */
export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const auth = getAuth(req);
    const clerkId = (auth as SessionAuthObject).userId;

    if (!clerkId) {
      sendBadRequest(res, 'Clerk ID is required', 'CLERK_ID_REQUIRED');
      return;
    }

    const user = await userService.getUserByClerkId(clerkId);

    if (!user) {
      sendNotFound(res, 'User profile not found', 'PROFILE_NOT_FOUND');
      return;
    }

    sendSuccess(res, user, 'Profile retrieved successfully');
  } catch (error) {
    logger.error('Error fetching user profile', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendInternalError(res, 'Failed to fetch profile', 'FETCH_PROFILE_ERROR');
  }
};

/**
 * Create a new user
 */
export const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userData = req.body;
    const newUser = await userService.createUser(userData);

    sendCreated(res, newUser, 'User created successfully');
  } catch (error) {
    logger.error('Error creating user', {
      error: error instanceof Error ? error.message : 'Unknown error',
      userData: req.body,
    });
    sendInternalError(res, 'Failed to create user', 'CREATE_USER_ERROR');
  }
};

/**
 * Update user
 */
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userData = req.body;

    const updatedUser = await userService.updateUser(id, userData);

    if (!updatedUser) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    sendSuccess(res, updatedUser, 'User updated successfully');
  } catch (error) {
    logger.error('Error updating user', {
      error: error instanceof Error ? error.message : 'Unknown error',
      userId: req.params.id,
    });
    sendInternalError(res, 'Failed to update user', 'UPDATE_USER_ERROR');
  }
};

/**
 * Delete user
 */
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deletedUser = await userService.deleteUser(id);

    if (!deletedUser) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    sendSuccess(res, deletedUser, 'User deleted successfully');
  } catch (error) {
    logger.error('Error deleting user', {
      error: error instanceof Error ? error.message : 'Unknown error',
      userId: req.params.id,
    });
    sendInternalError(res, 'Failed to delete user', 'DELETE_USER_ERROR');
  }
};

/**
 * Get all users with pagination
 */
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const users = await userService.getAllUsers(page, limit);

    sendSuccessWithPagination(
      res,
      users,
      {
        page,
        limit,
        total: users.length,
      },
      'Users retrieved successfully'
    );
  } catch (error) {
    logger.error('Error fetching users', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    sendInternalError(res, 'Failed to fetch users', 'FETCH_USERS_ERROR');
  }
};

/**
 * Get detailed user profile with active organization
 */
export const getDetailedProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    // @ts-ignore - user is added by syncUserWithOrg middleware
    const user = req.user;

    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }

    const detailedProfile = await userService.getUserDetailedProfile(user.id);

    if (!detailedProfile) {
      sendNotFound(res, 'User profile not found', 'PROFILE_NOT_FOUND');
      return;
    }

    sendSuccess(res, detailedProfile, 'Detailed profile retrieved successfully');
  } catch (error) {
    logger.error('Error fetching detailed user profile', {
      error: error instanceof Error ? error.message : 'Unknown error',
      // @ts-ignore
      userId: req.user?.id,
    });
    sendInternalError(res, 'Failed to fetch detailed profile', 'FETCH_DETAILED_PROFILE_ERROR');
  }
};
