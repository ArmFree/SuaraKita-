import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\s-]{9,15}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listOfficers(req, res, next) {
  try {
    const { district_id: districtId, active_only: activeOnly } = req.query;
    const conditions = ["u.role = 'petugas'"];
    const params = [];

    if (req.user.adminScope === 'kelurahan' && req.user.villageId) {
      params.push(req.user.villageId);
      conditions.push(`u.village_id = $${params.length}`);
    } else if (req.user.adminScope === 'kecamatan' && req.user.districtId) {
      params.push(req.user.districtId);
      conditions.push(`u.district_id = $${params.length}`);
    }

    if (districtId) {
      if (!UUID_RE.test(String(districtId))) {
        return res.status(400).json({
          success: false,
          message: 'Parameter district_id tidak valid.',
        });
      }
      params.push(districtId);
      conditions.push(`u.district_id = $${params.length}`);
    }

    if (activeOnly === 'true') {
      conditions.push('u.is_active = TRUE');
    }

    const sql = `
      SELECT u.user_id, u.nama, u.email, u.no_telepon, u.jabatan,
             u.district_id, u.village_id, u.is_active, u.created_at,
             d.nama AS district_name,
             v.nama AS village_name,
             COUNT(c.pengaduan_id) FILTER (
               WHERE c.status NOT IN ('Draft', 'Selesai', 'Ditolak')
             )::int AS active_cases
      FROM users u
      LEFT JOIN districts d ON d.district_id = u.district_id
      LEFT JOIN villages v ON v.village_id = u.village_id
      LEFT JOIN complaints c ON c.assigned_to = u.user_id
      WHERE ${conditions.join(' AND ')}
      GROUP BY u.user_id, d.nama, v.nama
      ORDER BY u.created_at DESC
    `;

    const result = await query(sql, params);
    return res.status(200).json({
      success: true,
      data: { items: result.rows },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createOfficer(req, res, next) {
  try {
    const {
      nama,
      email,
      no_telepon: noTelepon,
      jabatan,
      village_id: villageId,
      password,
    } = req.body || {};

    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama petugas minimal 2 karakter.',
      });
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Format email tidak valid.',
      });
    }

    if (noTelepon && !PHONE_RE.test(String(noTelepon).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Format nomor telepon tidak valid.',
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
        message: 'Pilih kelurahan tugas di Kota Depok yang valid.',
      });
    }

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

    const region = villageRes.rows[0];
    if (
      (req.user.adminScope === 'kelurahan' && req.user.villageId !== region.village_id) ||
      (req.user.adminScope === 'kecamatan' && req.user.districtId !== region.district_id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Anda hanya dapat membuat petugas di dalam wilayah kewenangan Anda.',
      });
    }

    const existing = await query('SELECT 1 FROM users WHERE LOWER(email) = $1', [
      normalizedEmail,
    ]);
    if (existing.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar di sistem.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const inserted = await query(
      `INSERT INTO users (nama, email, no_telepon, password_hash, role, district_id, village_id, jabatan)
       VALUES ($1, $2, $3, $4, 'petugas', $5, $6, $7)
       RETURNING user_id, nama, email, no_telepon, jabatan, district_id, village_id, is_active, created_at`,
      [
        nama.trim(),
        normalizedEmail,
        noTelepon ? String(noTelepon).trim() : null,
        passwordHash,
        region.district_id,
        region.village_id,
        jabatan?.trim() || 'Petugas Lapangan',
      ]
    );

    return res.status(201).json({
      success: true,
      message: `Akun petugas "${inserted.rows[0].nama}" berhasil dibuat.`,
      data: {
        officer: {
          ...inserted.rows[0],
          district_name: region.district_name,
          village_name: region.village_name,
          active_cases: 0,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleOfficerStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID petugas tidak valid.',
      });
    }

    const existing = await query(
      `SELECT user_id, nama, district_id, village_id, is_active
       FROM users
       WHERE user_id = $1 AND role = 'petugas'`,
      [id]
    );

    if (existing.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Petugas tidak ditemukan.',
      });
    }

    const officer = existing.rows[0];
    if (
      (req.user.adminScope === 'kelurahan' && req.user.villageId !== officer.village_id) ||
      (req.user.adminScope === 'kecamatan' && req.user.districtId !== officer.district_id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak berwenang mengubah petugas di luar wilayah Anda.',
      });
    }

    const nextActive =
      typeof req.body?.is_active === 'boolean'
        ? req.body.is_active
        : !officer.is_active;

    const updated = await query(
      `UPDATE users
       SET is_active = $1, updated_at = NOW()
       WHERE user_id = $2
       RETURNING user_id, nama, is_active`,
      [nextActive, id]
    );

    return res.status(200).json({
      success: true,
      message: `Status petugas "${updated.rows[0].nama}" diubah menjadi ${
        updated.rows[0].is_active ? 'Aktif' : 'Nonaktif'
      }.`,
      data: { officer: updated.rows[0] },
    });
  } catch (err) {
    return next(err);
  }
}
