import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  registerCitizen,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.',
  },
});

router.post('/register', authLimiter, registerCitizen);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, updateProfile);
router.patch('/password', authenticate, changePassword);

// Role-restricted verification endpoints (useful for Stage 5 RBAC checks)
router.get('/admin-check', authenticate, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Akses Admin terverifikasi.',
    scope: req.user.adminScope,
  });
});

router.get(
  '/staff-check',
  authenticate,
  authorizeRoles('admin', 'petugas'),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Akses Petugas/Admin terverifikasi.',
      role: req.user.role,
    });
  }
);

export default router;
