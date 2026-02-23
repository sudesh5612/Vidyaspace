import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { proctoringController } from './proctoring.controller';

const router = Router();

// Apply authentication and user sync middleware
router.use(requireAuth());
router.use(syncUserWithOrg);

router.post('/', proctoringController.createSession);
router.get('/:sessionId', proctoringController.getSession);
router.patch('/:sessionId/end', proctoringController.endSession);
router.delete('/:sessionId', proctoringController.deleteSession);

export default router;
