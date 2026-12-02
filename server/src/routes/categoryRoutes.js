import { Router } from 'express';
import { listActiveCategories } from '../controllers/categoryController.js';

const router = Router();

router.get('/', listActiveCategories);

export default router;
