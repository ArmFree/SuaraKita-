import { query } from '../config/db.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listPublicEmergencyContacts(req, res, next) {
  try {
    const { village_id: villageId } = req.query;
    const params = [];
    let regionFilter = 'e.village_id IS NULL';

    if (villageId && UUID_RE.test(String(villageId))) {
      params.push(villageId);
      regionFilter = `(e.village_id IS NULL OR e.village_id = $${params.length})`;
    }

    // Never expose unverified or inactive contacts publicly (EMG-01, EMG-05)
    const result = await query(
      `SELECT e.kontak_id, e.nama, e.nomor_telepon, e.deskripsi, e.kategori,
              e.village_id, v.nama AS village_name, d.nama AS district_name
       FROM emergency_contacts e
       LEFT JOIN villages v ON v.village_id = e.village_id
       LEFT JOIN districts d ON d.district_id = v.district_id
       WHERE e.is_active = TRUE AND e.is_verified = TRUE AND ${regionFilter}
       ORDER BY e.kategori ASC, e.nama ASC`,
      params
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEmergencyContactDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID kontak darurat tidak valid.',
      });
    }

    const result = await query(
      `SELECT e.kontak_id, e.nama, e.nomor_telepon, e.deskripsi, e.kategori,
              e.village_id, v.nama AS village_name, d.nama AS district_name
       FROM emergency_contacts e
       LEFT JOIN villages v ON v.village_id = e.village_id
       LEFT JOIN districts d ON d.district_id = v.district_id
       WHERE e.kontak_id = $1 AND e.is_active = TRUE AND e.is_verified = TRUE`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kontak darurat tidak ditemukan atau belum diverifikasi.',
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminEmergencyContacts(req, res, next) {
  try {
    const result = await query(
      `SELECT e.*, v.nama AS village_name, d.nama AS district_name
       FROM emergency_contacts e
       LEFT JOIN villages v ON v.village_id = e.village_id
       LEFT JOIN districts d ON d.district_id = v.district_id
       ORDER BY e.created_at DESC`
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createEmergencyContact(req, res, next) {
  try {
    const {
      nama,
      nomor_telepon: nomorTelepon,
      deskripsi,
      kategori,
      village_id: villageId,
      is_verified: isVerified = false,
      is_active: isActive = false,
    } = req.body || {};

    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama layanan darurat wajib diisi.',
      });
    }

    if (!nomorTelepon || typeof nomorTelepon !== 'string' || !nomorTelepon.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nomor telepon wajib diisi.',
      });
    }

    if (!kategori || typeof kategori !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Kategori kontak darurat wajib dipilih.',
      });
    }

    if (villageId && !UUID_RE.test(String(villageId))) {
      return res.status(400).json({
        success: false,
        message: 'ID kelurahan tidak valid.',
      });
    }

    const verifiedFlag = Boolean(isVerified);
    // Prevent unverified contacts from being active (EMG-01, SRS 2.5)
    if (Boolean(isActive) && !verifiedFlag) {
      return res.status(400).json({
        success: false,
        message: 'Kontak darurat yang belum diverifikasi tidak dapat diaktifkan.',
      });
    }

    const insertRes = await query(
      `INSERT INTO emergency_contacts
        (village_id, nama, nomor_telepon, deskripsi, kategori, is_verified, is_active, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        villageId || null,
        nama.trim(),
        nomorTelepon.trim(),
        deskripsi ? String(deskripsi).trim() : null,
        kategori.trim(),
        verifiedFlag,
        verifiedFlag ? Boolean(isActive) : false,
        req.user.userId,
      ]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'EMERGENCY_CONTACT_CREATED', 'emergency_contact', $2, $3)`,
      [
        req.user.userId,
        insertRes.rows[0].kontak_id,
        JSON.stringify({ nama: nama.trim(), isVerified: verifiedFlag }),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Kontak darurat berhasil ditambahkan.',
      data: insertRes.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateEmergencyContact(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID kontak darurat tidak valid.',
      });
    }

    const existingRes = await query(
      'SELECT * FROM emergency_contacts WHERE kontak_id = $1',
      [id]
    );
    if (existingRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kontak darurat tidak ditemukan.',
      });
    }

    const existing = existingRes.rows[0];
    const {
      nama,
      nomor_telepon: nomorTelepon,
      deskripsi,
      kategori,
      is_verified: isVerified,
      is_active: isActive,
    } = req.body || {};

    const nextVerified =
      typeof isVerified === 'boolean' ? isVerified : existing.is_verified;
    const nextActive =
      typeof isActive === 'boolean' ? isActive : existing.is_active;

    if (nextActive && !nextVerified) {
      return res.status(400).json({
        success: false,
        message: 'Kontak darurat harus diverifikasi terlebih dahulu sebelum diaktifkan.',
      });
    }

    const updated = await query(
      `UPDATE emergency_contacts
       SET nama = COALESCE($1, nama),
           nomor_telepon = COALESCE($2, nomor_telepon),
           deskripsi = COALESCE($3, deskripsi),
           kategori = COALESCE($4, kategori),
           is_verified = $5,
           is_active = $6,
           updated_at = NOW()
       WHERE kontak_id = $7
       RETURNING *`,
      [
        nama ? String(nama).trim() : null,
        nomorTelepon ? String(nomorTelepon).trim() : null,
        deskripsi !== undefined ? String(deskripsi).trim() : null,
        kategori ? String(kategori).trim() : null,
        nextVerified,
        nextVerified ? nextActive : false,
        id,
      ]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'EMERGENCY_CONTACT_UPDATED', 'emergency_contact', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({ isVerified: nextVerified, isActive: updated.rows[0].is_active }),
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Kontak darurat berhasil diperbarui.',
      data: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteEmergencyContact(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID kontak darurat tidak valid.',
      });
    }

    const deleted = await query(
      'DELETE FROM emergency_contacts WHERE kontak_id = $1 RETURNING kontak_id, nama',
      [id]
    );
    if (deleted.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kontak darurat tidak ditemukan.',
      });
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'EMERGENCY_CONTACT_DELETED', 'emergency_contact', $2, $3)`,
      [req.user.userId, id, JSON.stringify({ nama: deleted.rows[0].nama })]
    );

    return res.status(200).json({
      success: true,
      message: 'Kontak darurat berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}
