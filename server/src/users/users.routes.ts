import { Router } from 'express';
import * as userController from './users.controller';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';

const router = Router();

// Apply authentication to all user routes
router.use(requireAuth());

// Sync user with database and active organization after authentication
router.use(syncUserWithOrg);

/**
 * User Routes
 * Feature-based structure: Routes → Controller → Service → Repository
 */

// Get current user profile
router.get('/profile', userController.getProfile);

// Get detailed user profile with active organization
router.get('/detailedprofile', userController.getDetailedProfile);

// Get user by Clerk ID
router.get('/clerk/:clerkId', userController.getUserByClerkId);

// Get all users (with pagination)
router.get('/', userController.getAllUsers);

// Create new user
router.post('/', userController.createUser);

// Update user
router.put('/:id', userController.updateUser);

// Delete user
router.delete('/:id', userController.deleteUser);

export default router;
