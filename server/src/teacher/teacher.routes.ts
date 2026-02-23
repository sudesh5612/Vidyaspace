// src/modules/teacher/teacher.routes.ts
import { Router } from 'express';
import { requireAuth } from '@clerk/express';
import { syncUserWithOrg } from '../middleware/userSync';
import { teacherController } from './teacher.controller';

const router = Router();

// Apply authentication and user sync middleware
router.use(requireAuth());
router.use(syncUserWithOrg);

router.post('/', teacherController.create);
router.get('/:id', teacherController.get);
router.get('/organization/:organizationId', teacherController.list);
router.put('/:id', teacherController.update);
router.delete('/:id', teacherController.delete);

export default router;
