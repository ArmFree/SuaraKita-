import { Router } from 'express';
import {
  listModerationQueue,
  moderatePost,
  deleteAdminPost,
} from '../controllers/feedController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/moderation', listModerationQueue);
router.patch('/:id/moderate', moderatePost);
router.delete('/:id', deleteAdminPost);

export default router;
