import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { questionsController } from './question.controller';

const router = Router();

// Apply authentication and user sync middleware
router.use(requireAuth());
router.use(syncUserWithOrg);

router.post('/', questionsController.createQuestion);
router.get('/:id', questionsController.getQuestion);
router.get('/test/:testId', questionsController.listQuestions);
router.patch('/:id', questionsController.updateQuestion);
router.delete('/:id', questionsController.deleteQuestion);

export default router;
