import { Router } from 'express';
import {
  listAdminCategories,
  createCategory,
  updateCategory,
} from '../controllers/categoryController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listAdminCategories);
router.post('/', createCategory);
router.patch('/:id', updateCategory);

export default router;

