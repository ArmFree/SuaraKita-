import { query } from '../config/db.js';
import {
  uploadNewsCoverImage,
  deleteNewsCoverImage,
} from '../config/newsUpload.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_NEWS_STATUSES = ['Draft', 'Terbit', 'Diarsipkan'];

export async function listPublicNews(req, res, next) {
  try {
    const { category, search } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 6));
    const offset = (page - 1) * limit;

    const conditions = [`n.status = 'Terbit'`];
    const params = [];

    if (category && category !== 'Semua') {
      params.push(category);
      conditions.push(`n.kategori = $${params.length}`);
    }

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(n.judul ILIKE $${idx} OR COALESCE(n.ringkasan, '') ILIKE $${idx})`
      );
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [countRes, rowsRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total FROM news n ${where}`, params),
      query(
        `SELECT n.news_id, n.kategori, n.judul, n.ringkasan, n.isi, n.cover_image,
                n.tags, n.view_count, n.published_at, n.created_at,
                u.nama AS author_name
         FROM news n
         JOIN users u ON u.user_id = n.author_id
         ${where}
         ORDER BY COALESCE(n.published_at, n.created_at) DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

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

export async function getPublicNewsDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID berita tidak valid.',
      });
    }

    const result = await query(
      `UPDATE news n
       SET view_count = view_count + 1
       FROM users u
       WHERE n.news_id = $1 AND n.status = 'Terbit' AND u.user_id = n.author_id
       RETURNING n.news_id, n.kategori, n.judul, n.ringkasan, n.isi, n.cover_image,
                 n.tags, n.view_count, n.published_at, n.created_at,
                 u.nama AS author_name`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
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

export async function listAdminNews(req, res, next) {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const params = [];

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`n.status = $${params.length}`);
    }

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`n.judul ILIKE $${params.length}`);
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rowsRes, statsRes] = await Promise.all([
      query(
        `SELECT n.news_id, n.kategori, n.judul, n.ringkasan, n.isi, n.cover_image,
                n.tags, n.status, n.view_count, n.published_at, n.created_at, n.updated_at,
                u.nama AS author_name
         FROM news n
         JOIN users u ON u.user_id = n.author_id
         ${where}
         ORDER BY n.updated_at DESC`,
        params
      ),
      query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'Terbit')::int AS published_count,
           COUNT(*) FILTER (WHERE status = 'Draft')::int AS draft_count,
           COALESCE(SUM(view_count), 0)::int AS total_views
         FROM news`
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items: rowsRes.rows,
        stats: statsRes.rows[0],
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createAdminNews(req, res, next) {
  try {
    const {
      judul,
      kategori,
      ringkasan,
      isi,
      tags = [],
      status = 'Draft',
    } = req.body || {};

    if (!judul || typeof judul !== 'string' || judul.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Judul berita minimal 5 karakter.',
      });
    }
    if (!kategori || typeof kategori !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Kategori berita wajib dipilih.',
      });
    }
    if (!isi || typeof isi !== 'string' || isi.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Isi berita minimal 10 karakter.',
      });
    }
    if (!VALID_NEWS_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status berita tidak valid.',
      });
    }

    let parsedTags = tags;
    if (typeof tags === 'string') {
      try {
        const candidate = JSON.parse(tags);
        parsedTags = Array.isArray(candidate) ? candidate : tags.split(',');
      } catch {
        parsedTags = tags.split(',');
      }
    }

    const cleanTags = Array.isArray(parsedTags)
      ? parsedTags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    const coverImageUrl = req.file ? await uploadNewsCoverImage(req.file) : null;

    const insertRes = await query(
      `INSERT INTO news (author_id, kategori, judul, ringkasan, isi, cover_image, tags, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        req.user.userId,
        kategori.trim(),
        judul.trim(),
        ringkasan ? String(ringkasan).trim() : null,
        isi.trim(),
        coverImageUrl,
        cleanTags,
        status,
        status === 'Terbit' ? new Date() : null,
      ]
    );

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'NEWS_CREATED', 'news', $2, $3)`,
      [
        req.user.userId,
        insertRes.rows[0].news_id,
        JSON.stringify({ status, judul: judul.trim() }),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Konten berita berhasil dibuat.',
      data: insertRes.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminNews(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID berita tidak valid.',
      });
    }

    const existingRes = await query('SELECT * FROM news WHERE news_id = $1', [id]);
    if (existingRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    const existing = existingRes.rows[0];
    const {
      judul,
      kategori,
      ringkasan,
      isi,
      status,
      remove_cover_image: removeCoverImage,
    } = req.body || {};

    if (status && !VALID_NEWS_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status berita tidak valid.',
      });
    }

    let nextCoverImage = existing.cover_image;
    let oldImageToDelete = null;

    if (req.file) {
      nextCoverImage = await uploadNewsCoverImage(req.file);
      if (existing.cover_image && existing.cover_image !== nextCoverImage) {
        oldImageToDelete = existing.cover_image;
      }
    } else if (removeCoverImage === true || removeCoverImage === 'true') {
      if (existing.cover_image) {
        oldImageToDelete = existing.cover_image;
      }
      nextCoverImage = null;
    }

    const nextStatus = status || existing.status;
    const nextPublishedAt =
      nextStatus === 'Terbit' && !existing.published_at
        ? new Date()
        : existing.published_at;

    const updated = await query(
      `UPDATE news
       SET judul = COALESCE($1, judul),
           kategori = COALESCE($2, kategori),
           ringkasan = COALESCE($3, ringkasan),
           isi = COALESCE($4, isi),
           cover_image = $5,
           status = $6,
           published_at = $7,
           updated_at = NOW()
       WHERE news_id = $8
       RETURNING *`,
      [
        judul ? String(judul).trim() : null,
        kategori ? String(kategori).trim() : null,
        ringkasan !== undefined ? String(ringkasan).trim() : null,
        isi ? String(isi).trim() : null,
        nextCoverImage,
        nextStatus,
        nextPublishedAt,
        id,
      ]
    );

    if (oldImageToDelete) {
      await deleteNewsCoverImage(oldImageToDelete);
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'NEWS_UPDATED', 'news', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({ previousStatus: existing.status, newStatus: nextStatus }),
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Berita berhasil diperbarui.',
      data: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAdminNews(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID berita tidak valid.',
      });
    }

    const deleted = await query(
      'DELETE FROM news WHERE news_id = $1 RETURNING news_id, judul, cover_image',
      [id]
    );
    if (deleted.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    if (deleted.rows[0].cover_image) {
      await deleteNewsCoverImage(deleted.rows[0].cover_image);
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'NEWS_DELETED', 'news', $2, $3)`,
      [req.user.userId, id, JSON.stringify({ judul: deleted.rows[0].judul })]
    );

    return res.status(200).json({
      success: true,
      message: 'Berita berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}
