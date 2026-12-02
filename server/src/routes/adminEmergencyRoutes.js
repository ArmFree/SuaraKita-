import { Router } from 'express';
import {
  listAdminEmergencyContacts,
  createEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} from '../controllers/emergencyController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listAdminEmergencyContacts);
router.post('/', createEmergencyContact);
router.patch('/:id', updateEmergencyContact);
router.delete('/:id', deleteEmergencyContact);

export default router;
