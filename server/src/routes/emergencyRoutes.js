import { Router } from 'express';
import {
  listPublicEmergencyContacts,
  getPublicEmergencyContactDetail,
} from '../controllers/emergencyController.js';

const router = Router();

router.get('/', listPublicEmergencyContacts);
router.get('/:id', getPublicEmergencyContactDetail);

export default router;
