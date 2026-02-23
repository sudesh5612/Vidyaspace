/**
 * Subscription Routes
 * API endpoints for subscription management
 */
import { Router } from 'express';
import { subscriptionController } from './subscriptions.controller';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';

const router = Router();

/**
 * @route   GET /api/subscriptions/plans
 * @desc    Get all available subscription plans
 * @access  Public
 */
router.get('/plans', subscriptionController.getPlans);

router.use(requireAuth());
router.use(syncUserWithOrg);
/**
 * @route   GET /api/subscriptions/me
 * @desc    Get current user's subscription state
 * @access  Private
 */
router.get('/me', subscriptionController.getMySubscription);



/**
 * @route   POST /api/subscriptions
 * @desc    Create a new subscription
 * @access  Private
 */
router.post('/', subscriptionController.createSubscription);

/**
 * @route   POST /api/subscriptions/cancel
 * @desc    Cancel current subscription
 * @access  Private
 */
router.post('/cancel', subscriptionController.cancelSubscription);

/**
 * @route   POST /api/subscriptions/reactivate
 * @desc    Reactivate a canceled subscription
 * @access  Private
 */
router.post('/reactivate', subscriptionController.reactivateSubscription);

/**
 * @route   GET /api/subscriptions/invoices
 * @desc    Get user's invoices
 * @access  Private
 */
router.get('/invoices', subscriptionController.getInvoices);

/**
 * @route   POST /api/subscriptions/check-access
 * @desc    Check access to a specific feature
 * @access  Private
 */
router.post('/check-access', subscriptionController.checkAccess);

/**
 * @route   POST /api/subscriptions/check-content-access
 * @desc    Check access to specific content (test/course)
 * @access  Private
 */
router.post(
  '/check-content-access',
  subscriptionController.checkContentAccess
);

export default router;
