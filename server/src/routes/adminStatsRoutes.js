import { Router } from 'express';
import {
  getAdminDashboard,
  getAdminStatistics,
  exportComplaintsCsv,
  exportStatisticsPdf,
} from '../controllers/statsController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin', 'petugas'));

router.get('/dashboard', getAdminDashboard);
router.get('/statistics', getAdminStatistics);
router.get('/export/csv', exportComplaintsCsv);
router.get('/export/pdf', exportStatisticsPdf);

export default router;
