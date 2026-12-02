import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  trackPublicComplaint,
  createComplaint,
  listComplaints,
  getComplaintDetail,
  updateComplaint,
  assignComplaint,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import {
  getChatHistory,
  postChatMessage,
  markChatRead,
} from '../controllers/chatController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { handleUploadMiddleware } from '../config/upload.js';

const router = Router();

// Rate limiting to prevent ticket enumeration on public tracking
const trackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan pelacakan. Coba lagi nanti.',
  },
});

router.get('/track/:ticketNumber', trackingLimiter, trackPublicComplaint);

router.get('/', authenticate, listComplaints);
router.post(
  '/',
  authenticate,
  authorizeRoles('warga'),
  handleUploadMiddleware,
  createComplaint
);
router.get('/:id', authenticate, getComplaintDetail);
router.patch('/:id', authenticate, authorizeRoles('warga'), updateComplaint);
router.patch(
  '/:id/assign',
  authenticate,
  authorizeRoles('admin'),
  assignComplaint
);
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('admin', 'petugas'),
  updateComplaintStatus
);

router.get('/:id/chat', authenticate, getChatHistory);
router.post('/:id/chat', authenticate, postChatMessage);
router.patch('/:id/chat/read', authenticate, markChatRead);

export default router;
