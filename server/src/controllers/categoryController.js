import { query } from '../config/db.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listActiveCategories(req, res, next) {
  try {
    const result = await query(
      `SELECT kategori_id, nama, deskripsi
       FROM complaint_categories
       WHERE is_active = TRUE
       ORDER BY nama ASC`
    );
    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminCategories(req, res, next) {
  try {
    const result = await query(
      `SELECT kategori_id, nama, deskripsi, is_active, created_at, updated_at
       FROM complaint_categories
       ORDER BY nama ASC`
    );
    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { nama, deskripsi } = req.body || {};
    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori minimal 2 karakter.',
      });
    }

    const existing = await query(
      'SELECT 1 FROM complaint_categories WHERE LOWER(nama) = LOWER($1)',
      [nama.trim()]
    );
    if (existing.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Kategori dengan nama tersebut sudah ada.',
      });
    }

    const insertRes = await query(
      `INSERT INTO complaint_categories (nama, deskripsi, is_active)
       VALUES ($1, $2, TRUE)
       RETURNING *`,
      [nama.trim(), deskripsi ? String(deskripsi).trim() : null]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'CATEGORY_CREATED', 'complaint_category', $2, $3)`,
      [
        req.user.userId,
        insertRes.rows[0].kategori_id,
        JSON.stringify({ nama: nama.trim() }),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan.',
      data: insertRes.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID kategori tidak valid.',
      });
    }

    const existing = await query(
      'SELECT * FROM complaint_categories WHERE kategori_id = $1',
      [id]
    );
    if (existing.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan.',
      });
    }

    const { nama, deskripsi, is_active: isActive } = req.body || {};
    if (nama !== undefined && String(nama).trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori minimal 2 karakter.',
      });
    }

    const updated = await query(
      `UPDATE complaint_categories
       SET nama = COALESCE($1, nama),
           deskripsi = COALESCE($2, deskripsi),
           is_active = COALESCE($3, is_active),
           updated_at = NOW()
       WHERE kategori_id = $4
       RETURNING *`,
      [
        nama ? String(nama).trim() : null,
        deskripsi !== undefined ? String(deskripsi).trim() : null,
        typeof isActive === 'boolean' ? isActive : null,
        id,
      ]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'CATEGORY_UPDATED', 'complaint_category', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({ isActive: updated.rows[0].is_active }),
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      data: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

