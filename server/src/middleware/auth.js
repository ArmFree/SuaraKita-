import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

export const AUTH_COOKIE_NAME = 'suarakita_token';

export function signAuthToken(user) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign(
    {
      sub: user.user_id,
      role: user.role,
      adminScope: user.admin_scope || null,
      districtId: user.district_id || null,
      villageId: user.village_id || null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
  });
}

export async function authenticate(req, res, next) {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : null;
    const token = req.cookies?.[AUTH_COOKIE_NAME] || bearer;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.',
      });
    }

    if (!env.jwtSecret) {
      return res.status(500).json({
        success: false,
        message: 'Konfigurasi JWT_SECRET server belum diatur.',
      });
    }

    const payload = jwt.verify(token, env.jwtSecret);

    const result = await query(
      `SELECT u.user_id, u.nama, u.email, u.no_telepon, u.role, u.admin_scope,
              u.district_id, u.village_id, u.jabatan, u.is_active,
              u.notif_status_enabled, u.notif_news_enabled,
              u.notif_new_report_enabled, u.notif_daily_summary,
              d.nama AS district_name, v.nama AS village_name
       FROM users u
       LEFT JOIN districts d ON d.district_id = u.district_id
       LEFT JOIN villages v ON v.village_id = u.village_id
       WHERE u.user_id = $1`,
      [payload.sub]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Sesi tidak valid atau akun telah dinonaktifkan.',
      });
    }

    req.user = {
      userId: user.user_id,
      nama: user.nama,
      email: user.email,
      noTelepon: user.no_telepon,
      role: user.role,
      adminScope: user.admin_scope,
      districtId: user.district_id,
      villageId: user.village_id,
      districtName: user.district_name,
      villageName: user.village_name,
      jabatan: user.jabatan,
      notifStatusEnabled: user.notif_status_enabled,
      notifNewsEnabled: user.notif_news_enabled,
      notifNewReportEnabled: user.notif_new_report_enabled,
      notifDailySummary: user.notif_daily_summary,
    };

    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Token tidak valid atau telah kedaluwarsa.',
    });
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Autentikasi diperlukan.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin untuk mengakses sumber daya ini.',
      });
    }

    return next();
  };
}

/**
 * Enforces complaint-level ownership, Petugas assignment + region,
 * and Admin regional scope (kelurahan, kecamatan, kota).
 */
export function canAccessComplaint(user, complaint) {
  if (!user || !complaint) return false;

  if (user.role === 'warga') {
    return complaint.user_id === user.userId;
  }

  if (user.role === 'petugas') {
    if (complaint.assigned_to !== user.userId) return false;
    if (user.villageId && complaint.village_id === user.villageId) return true;
    if (user.districtId && complaint.district_id === user.districtId) return true;
    return false;
  }

  if (user.role === 'admin') {
    if (user.adminScope === 'kota') return true;
    if (user.adminScope === 'kecamatan') {
      return Boolean(user.districtId) && complaint.district_id === user.districtId;
    }
    if (user.adminScope === 'kelurahan') {
      return Boolean(user.villageId) && complaint.village_id === user.villageId;
    }
    return false;
  }

  return false;
}
