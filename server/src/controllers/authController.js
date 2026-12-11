import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
} from '../middleware/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\s-]{9,15}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getRedirectPath(role) {
  return role === 'warga' ? '/warga/dashboard' : '/admin/dashboard';
}

function sanitizeUser(row) {
  return {
    userId: row.user_id,
    nama: row.nama,
    email: row.email,
    noTelepon: row.no_telepon,
    role: row.role,
    adminScope: row.admin_scope || null,
    districtId: row.district_id || null,
    villageId: row.village_id || null,
    districtName: row.district_name || null,
    villageName: row.village_name || null,
    jabatan: row.jabatan || null,
  };
}

export async function registerCitizen(req, res, next) {
  try {
    const { nama, email, no_telepon: noTelepon, password, village_id: villageId } =
      req.body || {};

    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap minimal 2 karakter.',
      });
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Format email tidak valid.',
      });
    }

    if (!noTelepon || !PHONE_RE.test(String(noTelepon).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Nomor telepon tidak valid.',
      });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi minimal 8 karakter.',
      });
    }

    if (!villageId || !UUID_RE.test(String(villageId))) {
      return res.status(400).json({
        success: false,
        message: 'Pilih kelurahan domisili di Kota Depok yang valid.',
      });
    }

    // Verify active village and its parent district (REG-01, REG-02)
    const villageRes = await query(
      `SELECT v.village_id, v.district_id, v.nama AS village_name, d.nama AS district_name
       FROM villages v
       JOIN districts d ON d.district_id = v.district_id
       WHERE v.village_id = $1 AND v.is_active = TRUE AND d.is_active = TRUE`,
      [villageId]
    );
    if (villageRes.rowCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'Wilayah kelurahan tidak ditemukan atau tidak aktif.',
      });
    }

    const existing = await query(
      'SELECT 1 FROM users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );
    if (existing.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const region = villageRes.rows[0];

    // Force role = 'warga' regardless of any payload role field (AUTH-05)
    const insertRes = await query(
      `INSERT INTO users (nama, email, no_telepon, password_hash, role, district_id, village_id)
       VALUES ($1, $2, $3, $4, 'warga', $5, $6)
       RETURNING user_id, nama, email, no_telepon, role, admin_scope, district_id, village_id, jabatan`,
      [
        nama.trim(),
        normalizedEmail,
        String(noTelepon).trim(),
        passwordHash,
        region.district_id,
        region.village_id,
      ]
    );

    const createdUser = {
      ...insertRes.rows[0],
      district_name: region.district_name,
      village_name: region.village_name,
    };

    const token = signAuthToken(createdUser);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil.',
      data: {
        user: sanitizeUser(createdUser),
        token,
        redirectTo: getRedirectPath('warga'),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!EMAIL_RE.test(normalizedEmail) || !password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Email dan kata sandi wajib diisi dengan format yang benar.',
      });
    }

    const result = await query(
      `SELECT u.user_id, u.nama, u.email, u.no_telepon, u.password_hash, u.role,
              u.admin_scope, u.district_id, u.village_id, u.jabatan, u.is_active,
              d.nama AS district_name, v.nama AS village_name
       FROM users u
       LEFT JOIN districts d ON d.district_id = u.district_id
       LEFT JOIN villages v ON v.village_id = u.village_id
       WHERE LOWER(u.email) = $1`,
      [normalizedEmail]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Email atau kata sandi salah.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau kata sandi salah.',
      });
    }

    await query(
      'UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE user_id = $1',
      [user.user_id]
    );

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: {
        user: sanitizeUser(user),
        token,
        redirectTo: getRedirectPath(user.role),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logout berhasil.',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const { nama, no_telepon: noTelepon, notif_status_enabled, notif_news_enabled } =
      req.body || {};

    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap minimal 2 karakter.',
      });
    }

    if (noTelepon && !PHONE_RE.test(String(noTelepon).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Format nomor telepon tidak valid.',
      });
    }

    const updated = await query(
      `UPDATE users
       SET nama = $1,
           no_telepon = COALESCE($2, no_telepon),
           notif_status_enabled = COALESCE($3, notif_status_enabled),
           notif_news_enabled = COALESCE($4, notif_news_enabled),
           updated_at = NOW()
       WHERE user_id = $5
       RETURNING user_id, nama, email, no_telepon, role, admin_scope, district_id, village_id, jabatan`,
      [
        nama.trim(),
        noTelepon ? String(noTelepon).trim() : null,
        typeof notif_status_enabled === 'boolean' ? notif_status_enabled : null,
        typeof notif_news_enabled === 'boolean' ? notif_news_enabled : null,
        req.user.userId,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui.',
      data: { user: sanitizeUser(updated.rows[0]) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi saat ini dan kata sandi baru (min. 8 karakter) wajib diisi.',
      });
    }

    const userRes = await query(
      'SELECT password_hash FROM users WHERE user_id = $1',
      [req.user.userId]
    );
    const isMatch = await bcrypt.compare(
      currentPassword,
      userRes.rows[0].password_hash
    );
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi saat ini tidak sesuai.',
      });
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE user_id = $2',
      [nextHash, req.user.userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Kata sandi berhasil diperbarui.',
    });
  } catch (err) {
    return next(err);
  }
}
