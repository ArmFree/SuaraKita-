import { Router } from 'express';
import {
  listOfficers,
  createOfficer,
  toggleOfficerStatus,
} from '../controllers/officerController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listOfficers);
router.post('/', createOfficer);
router.patch('/:id/status', toggleOfficerStatus);

export default router;
