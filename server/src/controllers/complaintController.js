import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { pool, query } from '../config/db.js';
import { canAccessComplaint } from '../middleware/auth.js';
import {
  createNotification,
  notifyRegionAdminsOnSubmission,
} from '../services/notificationService.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const OFFICIAL_STATUSES = [
  'Diajukan',
  'Diverifikasi',
  'Diproses',
  'Selesai',
  'Ditolak',
  'Membutuhkan Informasi',
];

const TICKET_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateTicketNumber() {
  const bytes = crypto.randomBytes(8);
  let code = 'SK-';
  for (let i = 0; i < 8; i += 1) {
    code += TICKET_ALPHABET[bytes[i] % TICKET_ALPHABET.length];
  }
  return code;
}

async function cleanupUploadedFiles(files = []) {
  for (const file of files) {
    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }
  }
}

export async function trackPublicComplaint(req, res, next) {
  try {
    const ticket = String(req.params.ticketNumber || '')
      .trim()
      .toUpperCase();

    if (!/^SK-[A-Z0-9]{6,20}$/.test(ticket)) {
      return res.status(400).json({
        success: false,
        message: 'Format nomor tiket tidak valid.',
      });
    }

    const complaintRes = await query(
      `SELECT laporan_id, ticket_number, status, created_at
       FROM complaints
       WHERE ticket_number = $1 AND status <> 'Draft'`,
      [ticket]
    );

    if (complaintRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Nomor tiket tidak ditemukan.',
      });
    }

    const row = complaintRes.rows[0];
    const progressRes = await query(
      `SELECT progress_id, new_status, note, created_at
       FROM complaint_progress
       WHERE laporan_id = $1 AND is_public_visible = TRUE
       ORDER BY created_at DESC`,
      [row.laporan_id]
    );

    // Strictly anonymized public response (CMP-06: no personal/sensitive details)
    return res.status(200).json({
      success: true,
      data: {
        ticketNumber: row.ticket_number,
        status: row.status,
        createdAt: row.created_at,
        timeline: progressRes.rows.map((p) => ({
          id: p.progress_id,
          status: p.new_status,
          note: p.note || `Status laporan diperbarui menjadi ${p.new_status}.`,
          createdAt: p.created_at,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createComplaint(req, res, next) {
  const uploadedFiles = req.files || [];
  const client = await pool.connect();

  try {
    const {
      judul,
      kategori_id: kategoriId,
      village_id: villageId,
      lokasi,
      deskripsi,
      status: requestedStatus,
    } = req.body || {};

    const targetStatus = requestedStatus === 'Draft' ? 'Draft' : 'Diajukan';

    if (!judul || typeof judul !== 'string' || judul.trim().length < 5) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Judul laporan minimal 5 karakter.',
      });
    }

    if (!kategoriId || !UUID_RE.test(String(kategoriId))) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Kategori pengaduan wajib dipilih.',
      });
    }

    if (!villageId || !UUID_RE.test(String(villageId))) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Kelurahan lokasi kejadian wajib dipilih.',
      });
    }

    if (!deskripsi || typeof deskripsi !== 'string' || deskripsi.trim().length < 15) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Uraian masalah minimal 15 karakter.',
      });
    }

    // Verify active incident village & category
    const [villageRes, catRes] = await Promise.all([
      client.query(
        'SELECT village_id FROM villages WHERE village_id = $1 AND is_active = TRUE',
        [villageId]
      ),
      client.query(
        'SELECT kategori_id FROM complaint_categories WHERE kategori_id = $1 AND is_active = TRUE',
        [kategoriId]
      ),
    ]);

    if (villageRes.rowCount === 0) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Lokasi kelurahan kejadian tidak valid atau tidak aktif.',
      });
    }

    if (catRes.rowCount === 0) {
      await cleanupUploadedFiles(uploadedFiles);
      return res.status(400).json({
        success: false,
        message: 'Kategori pengaduan tidak valid atau tidak aktif.',
      });
    }

    const ticketNumber = generateTicketNumber();

    await client.query('BEGIN');


const insertRes = await client.query(
  `WITH target_district AS (
     SELECT district_id
     FROM villages
     WHERE village_id = $3
   ),
   candidate AS (
     SELECT u.user_id
     FROM users u
     CROSS JOIN target_district td
     WHERE u.role = 'petugas'
       AND u.is_active = TRUE
       AND (
         u.village_id = $3
         OR (
           u.village_id IS NULL
           AND u.district_id = td.district_id
         )
       )
       AND $8 <> 'Draft'
     ORDER BY
       CASE WHEN u.village_id = $3 THEN 0 ELSE 1 END,
       (
         SELECT COUNT(*)
         FROM complaints c
         WHERE c.assigned_to = u.user_id
           AND c.status NOT IN ('Draft', 'Selesai', 'Ditolak')
       ) ASC,
       u.created_at ASC
     LIMIT 1
   )
   INSERT INTO complaints
     (ticket_number, user_id, village_id, kategori_id,
      assigned_to, judul, deskripsi, lokasi, status, is_private)
   VALUES
     ($1, $2, $3, $4, (SELECT user_id FROM candidate),
      $5, $6, $7, $8, TRUE)
   RETURNING laporan_id, ticket_number, status,
             assigned_to, created_at, updated_at`,
  [
    ticketNumber,
    req.user.userId,
    villageId,
    kategoriId,
    judul.trim(),
    deskripsi.trim(),
    lokasi ? String(lokasi).trim() : null,
    targetStatus,
  ]
);


    const created = insertRes.rows[0];

    if (targetStatus === 'Diajukan') {
      await client.query(
        `INSERT INTO complaint_progress
          (laporan_id, previous_status, new_status, note, changed_by, is_public_visible)
         VALUES ($1, NULL, 'Diajukan', 'Laporan diajukan ke sistem SuaraKita.', $2, TRUE)`,
        [created.laporan_id, req.user.userId]
      );

      await notifyRegionAdminsOnSubmission(client, {
        villageId,
        ticketNumber: created.ticket_number,
        laporanId: created.laporan_id,
        io: req.app.get('io'),
      });
    }

    for (const file of uploadedFiles) {
      await client.query(
        `INSERT INTO attachments
          (uploaded_by, laporan_id, file_name, file_path, mime_type, file_size)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          req.user.userId,
          created.laporan_id,
          file.originalname,
          file.filename,
          file.mimetype,
          file.size,
        ]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, $2, 'complaint', $3, $4)`,
      [
        req.user.userId,
        targetStatus === 'Draft' ? 'COMPLAINT_DRAFT_CREATED' : 'COMPLAINT_CREATED',
        created.laporan_id,
        JSON.stringify({ ticketNumber: created.ticket_number, status: targetStatus }),
      ]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message:
        targetStatus === 'Draft'
          ? 'Draft laporan berhasil disimpan.'
          : 'Laporan berhasil dikirim.',
      data: {
        laporanId: created.laporan_id,
        ticketNumber: created.ticket_number,
        status: created.status,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    await cleanupUploadedFiles(uploadedFiles);
    return next(err);
  } finally {
    client.release();
  }
}

export async function listComplaints(req, res, next) {
  try {
    const { status, search } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    // Role & regional incident-location scoping
    if (req.user.role === 'warga') {
      params.push(req.user.userId);
      conditions.push(`c.user_id = $${params.length}`);
    } else if (req.user.role === 'petugas') {
      params.push(req.user.userId);
      conditions.push(`c.assigned_to = $${params.length}`);
      if (req.user.districtId) {
        params.push(req.user.districtId);
        conditions.push(`v.district_id = $${params.length}`);
      }
      conditions.push(`c.status <> 'Draft'`);
    } else if (req.user.role === 'admin') {
      conditions.push(`c.status <> 'Draft'`);
      if (req.user.adminScope === 'kelurahan' && req.user.villageId) {
        params.push(req.user.villageId);
        conditions.push(`c.village_id = $${params.length}`);
      } else if (req.user.adminScope === 'kecamatan' && req.user.districtId) {
        params.push(req.user.districtId);
        conditions.push(`v.district_id = $${params.length}`);
      }
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`c.status = $${params.length}`);
    }

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(c.judul ILIKE $${idx} OR c.ticket_number ILIKE $${idx} OR COALESCE(c.lokasi, '') ILIKE $${idx})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::int AS total
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       ${whereClause}`,
      params
    );

    const listParams = [...params, limit, offset];
    const rowsRes = await query(
      `SELECT c.laporan_id, c.ticket_number, c.judul, c.status, c.lokasi,
              c.created_at, c.updated_at, c.assigned_to,
              cat.nama AS category_name,
              v.nama AS village_name,
              d.nama AS district_name,
              u.nama AS reporter_name,
              o.nama AS assigned_officer_name
       FROM complaints c
       JOIN complaint_categories cat ON cat.kategori_id = c.kategori_id
       JOIN villages v ON v.village_id = c.village_id
       JOIN districts d ON d.district_id = v.district_id
       JOIN users u ON u.user_id = c.user_id
       LEFT JOIN users o ON o.user_id = c.assigned_to
       ${whereClause}
       ORDER BY c.updated_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return res.status(200).json({
      success: true,
      data: {
        items: rowsRes.rows,
        total: countRes.rows[0].total,
        page,
        limit,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getComplaintDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengaduan tidak valid.',
      });
    }

    const detailRes = await query(
      `SELECT c.*, v.district_id, v.nama AS village_name, d.nama AS district_name,
              cat.nama AS category_name,
              u.nama AS reporter_name, u.no_telepon AS reporter_phone,
              o.nama AS assigned_officer_name
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       JOIN districts d ON d.district_id = v.district_id
       JOIN complaint_categories cat ON cat.kategori_id = c.kategori_id
       JOIN users u ON u.user_id = c.user_id
       LEFT JOIN users o ON o.user_id = c.assigned_to
       WHERE c.laporan_id = $1`,
      [id]
    );

    if (detailRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengaduan tidak ditemukan.',
      });
    }

    const complaint = detailRes.rows[0];
    if (!canAccessComplaint(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin melihat detail pengaduan ini.',
      });
    }

    const [attachmentsRes, historyRes] = await Promise.all([
      query(
        `SELECT lampiran_id, file_name, mime_type, file_size, created_at
         FROM attachments
         WHERE laporan_id = $1
         ORDER BY created_at ASC`,
        [id]
      ),
      query(
        `SELECT p.progress_id, p.previous_status, p.new_status, p.note, p.created_at,
                u.nama AS actor_name, u.role AS actor_role
         FROM complaint_progress p
         JOIN users u ON u.user_id = p.changed_by
         WHERE p.laporan_id = $1
         ORDER BY p.created_at DESC`,
        [id]
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...complaint,
        attachments: attachmentsRes.rows,
        history: historyRes.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateComplaint(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengaduan tidak valid.',
      });
    }

    const existingRes = await client.query(
      'SELECT * FROM complaints WHERE laporan_id = $1',
      [id]
    );
    if (existingRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengaduan tidak ditemukan.',
      });
    }

    const complaint = existingRes.rows[0];
    if (complaint.user_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda hanya dapat mengubah laporan milik sendiri.',
      });
    }

    if (!['Draft', 'Membutuhkan Informasi'].includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: 'Laporan hanya dapat diubah saat berstatus Draft atau Membutuhkan Informasi.',
      });
    }

    const { judul, deskripsi, lokasi, submit } = req.body || {};
    const nextStatus =
      submit === true || submit === 'true' ? 'Diajukan' : complaint.status;

    await client.query('BEGIN');

    const updated = await client.query(
      `UPDATE complaints
       SET judul = COALESCE($1, judul),
           deskripsi = COALESCE($2, deskripsi),
           lokasi = COALESCE($3, lokasi),
           status = $4,
           updated_at = NOW()
       WHERE laporan_id = $5
       RETURNING laporan_id, ticket_number, status, updated_at`,
      [
        judul ? String(judul).trim() : null,
        deskripsi ? String(deskripsi).trim() : null,
        lokasi !== undefined ? String(lokasi).trim() : null,
        nextStatus,
        id,
      ]
    );

    if (nextStatus !== complaint.status) {
      await client.query(
        `INSERT INTO complaint_progress
          (laporan_id, previous_status, new_status, note, changed_by, is_public_visible)
         VALUES ($1, $2, $3, 'Pelapor mengirim pembaruan laporan.', $4, TRUE)`,
        [id, complaint.status, nextStatus, req.user.userId]
      );
    }

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: 'Laporan berhasil diperbarui.',
      data: updated.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

export async function assignComplaint(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { officer_id: officerId } = req.body || {};

    if (!UUID_RE.test(id) || !officerId || !UUID_RE.test(String(officerId))) {
      return res.status(400).json({
        success: false,
        message: 'ID pengaduan atau ID petugas tidak valid.',
      });
    }

    const complaintRes = await client.query(
      `SELECT c.*, v.district_id
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       WHERE c.laporan_id = $1`,
      [id]
    );
    if (complaintRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengaduan tidak ditemukan.',
      });
    }

    const complaint = complaintRes.rows[0];
    if (!canAccessComplaint(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin wilayah untuk menugaskan laporan ini.',
      });
    }

    const officerRes = await client.query(
      `SELECT user_id, nama, role, district_id, is_active
       FROM users
       WHERE user_id = $1`,
      [officerId]
    );
    const officer = officerRes.rows[0];
    if (!officer || !officer.is_active || officer.role !== 'petugas') {
      return res.status(400).json({
        success: false,
        message: 'Petugas tidak ditemukan atau tidak aktif.',
      });
    }

    if (officer.district_id && officer.district_id !== complaint.district_id) {
      return res.status(400).json({
        success: false,
        message: 'Petugas harus berasal dari kecamatan lokasi kejadian yang sama.',
      });
    }

    await client.query('BEGIN');

    await client.query(
      `UPDATE complaints
       SET assigned_to = $1, assigned_at = NOW(), updated_at = NOW()
       WHERE laporan_id = $2`,
      [officer.user_id, id]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'COMPLAINT_ASSIGNED', 'complaint', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({ assignedTo: officer.user_id, officerName: officer.nama }),
      ]
    );

    await createNotification(client, {
      userId: officer.user_id,
      tipe: 'COMPLAINT_ASSIGNED',
      judul: `Penugasan baru #${complaint.ticket_number}`,
      pesan: `Anda ditugaskan menangani laporan "${complaint.judul}".`,
      referenceId: id,
      io: req.app.get('io'),
    });

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: `Laporan berhasil ditugaskan kepada ${officer.nama}.`,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

export async function updateComplaintStatus(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status: nextStatus, note } = req.body || {};

    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID pengaduan tidak valid.',
      });
    }

    if (!OFFICIAL_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status pengaduan tidak valid.',
      });
    }

    if (
      ['Ditolak', 'Membutuhkan Informasi'].includes(nextStatus) &&
      (!note || !String(note).trim())
    ) {
      return res.status(400).json({
        success: false,
        message: `Alasan/catatan wajib diisi untuk status ${nextStatus}.`,
      });
    }

    const complaintRes = await client.query(
      `SELECT c.*, v.district_id
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       WHERE c.laporan_id = $1`,
      [id]
    );
    if (complaintRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pengaduan tidak ditemukan.',
      });
    }

    const complaint = complaintRes.rows[0];
    if (!canAccessComplaint(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin mengubah status laporan ini.',
      });
    }

    await client.query('BEGIN');

    await client.query(
      `UPDATE complaints
       SET status = $1, updated_at = NOW()
       WHERE laporan_id = $2`,
      [nextStatus, id]
    );

    await client.query(
      `INSERT INTO complaint_progress
        (laporan_id, previous_status, new_status, note, changed_by, is_public_visible)
       VALUES ($1, $2, $3, $4, $5, TRUE)`,
      [
        id,
        complaint.status,
        nextStatus,
        note ? String(note).trim() : null,
        req.user.userId,
      ]
    );

    await createNotification(client, {
      userId: complaint.user_id,
      tipe: 'COMPLAINT_STATUS',
      judul: `Status laporan #${complaint.ticket_number} diperbarui`,
      pesan: `Status laporan Anda berubah menjadi ${nextStatus}.`,
      referenceId: id,
      io: req.app.get('io'),
    });

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'COMPLAINT_STATUS_UPDATED', 'complaint', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({
          previousStatus: complaint.status,
          newStatus: nextStatus,
        }),
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: `Status laporan diperbarui menjadi ${nextStatus}.`,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}
