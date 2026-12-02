import { Router } from 'express';
import {
  listPublicNews,
  getPublicNewsDetail,
} from '../controllers/newsController.js';

const router = Router();

router.get('/', listPublicNews);
router.get('/:id', getPublicNewsDetail);

export default router;
