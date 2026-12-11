import { Router } from 'express';
import {
  listAdminNews,
  createAdminNews,
  updateAdminNews,
  deleteAdminNews,
} from '../controllers/newsController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { handleNewsImageUpload } from '../config/newsUpload.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listAdminNews);
router.post('/', handleNewsImageUpload, createAdminNews);
router.patch('/:id', handleNewsImageUpload, updateAdminNews);
router.delete('/:id', deleteAdminNews);

export default router;
