import { Router } from 'express';
import {
  listAdminNews,
  createAdminNews,
  updateAdminNews,
  deleteAdminNews,
} from '../controllers/newsController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listAdminNews);
router.post('/', createAdminNews);
router.patch('/:id', updateAdminNews);
router.delete('/:id', deleteAdminNews);

export default router;
