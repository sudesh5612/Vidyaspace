/**
 * Dashboard Routes
 * Handles dashboard data endpoints
 */
import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { dashboardController } from './dashboard.controller';

const router = Router();

// Apply authentication and user sync middleware
router.use(requireAuth());
router.use(syncUserWithOrg);

/**
 * GET /api/dashboard
 * Get dashboard data for the current user
 */
router.get('/', dashboardController.getDashboard);

export default router;