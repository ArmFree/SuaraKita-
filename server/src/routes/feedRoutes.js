import { Router } from 'express';
import {
  listPublicFeed,
  listMyPosts,
  createCitizenPost,
  updateMyPost,
  deleteMyPost,
} from '../controllers/feedController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', listPublicFeed);
router.get('/my', authenticate, authorizeRoles('warga'), listMyPosts);
router.post('/', authenticate, authorizeRoles('warga'), createCitizenPost);
router.patch('/:id', authenticate, authorizeRoles('warga'), updateMyPost);
router.delete('/:id', authenticate, authorizeRoles('warga'), deleteMyPost);

export default router;
