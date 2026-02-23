/**
 * Organizations Routes
 * Handles organization management endpoints
 */
import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { organizationsController } from './organizations.controller';

const router = Router();

// Apply authentication and user sync middleware
router.use(requireAuth());
router.use(syncUserWithOrg);

/**
 * Organization Routes
 * Feature-based structure: Routes → Controller → Service → Repository
 */

// Get user profile with active organization
router.get('/profile', organizationsController.getUserProfile);

// Create new organization
router.post('/create', organizationsController.createOrganization);

// Get all organizations for current user
router.get('/', organizationsController.getUserOrganizations);

// Update organization
router.patch('/:orgId/edit', organizationsController.updateOrganization);

// Set active organization
router.patch('/setActiveOrg', organizationsController.setActiveOrganization);

export default router;
