import { pool, query } from '../config/db.js';
import { createNotification } from '../services/notificationService.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function canAdminModeratePost(user, post) {
  if (!user || user.role !== 'admin') return false;
  if (user.adminScope === 'kota') return true;
  if (user.adminScope === 'kecamatan') {
    return Boolean(user.districtId) && post.district_id === user.districtId;
  }
  if (user.adminScope === 'kelurahan') {
    return Boolean(user.villageId) && post.village_id === user.villageId;
  }
  return false;
}

export async function listPublicFeed(req, res, next) {
  try {
    const { village_id: villageId, district_id: districtId } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    // Never expose pending, rejected, or hidden posts on public feed (SRS 5.1)
    const conditions = [`p.moderation_status = 'approved'`];
    const params = [];

    if (villageId && UUID_RE.test(String(villageId))) {
      params.push(villageId);
      conditions.push(`p.village_id = $${params.length}`);
    } else if (districtId && UUID_RE.test(String(districtId))) {
      params.push(districtId);
      conditions.push(`v.district_id = $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [countRes, rowsRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total
         FROM citizen_posts p
         JOIN villages v ON v.village_id = p.village_id
         ${where}`,
        params
      ),
      query(
        `SELECT p.post_id, p.judul, p.isi, p.created_at, p.moderated_at,
                u.nama AS author_name,
                v.nama AS village_name, d.nama AS district_name
         FROM citizen_posts p
         JOIN users u ON u.user_id = p.user_id
         JOIN villages v ON v.village_id = p.village_id
         JOIN districts d ON d.district_id = v.district_id
         ${where}
         ORDER BY COALESCE(p.moderated_at, p.created_at) DESC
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

export async function listMyPosts(req, res, next) {
  try {
    const result = await query(
      `SELECT p.post_id, p.judul, p.isi, p.moderation_status,
              p.moderation_reason, p.moderated_at, p.created_at, p.updated_at,
              v.nama AS village_name, d.nama AS district_name
       FROM citizen_posts p
       JOIN villages v ON v.village_id = p.village_id
       JOIN districts d ON d.district_id = v.district_id
       WHERE p.user_id = $1
       ORDER BY p.updated_at DESC`,
      [req.user.userId]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createCitizenPost(req, res, next) {
  try {
    const { judul, isi } = req.body || {};

    if (!judul || typeof judul !== 'string' || judul.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Judul postingan minimal 5 karakter.',
      });
    }
    if (!isi || typeof isi !== 'string' || isi.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Isi postingan minimal 10 karakter.',
      });
    }
    if (!req.user.villageId) {
      return res.status(400).json({
        success: false,
        message: 'Akun warga harus memiliki wilayah domisili yang valid.',
      });
    }

    const insertRes = await query(
      `INSERT INTO citizen_posts (user_id, village_id, judul, isi, moderation_status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING post_id, judul, isi, moderation_status, created_at`,
      [req.user.userId, req.user.villageId, judul.trim(), isi.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Postingan berhasil dikirim dan menunggu moderasi Admin.',
      data: insertRes.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyPost(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID postingan tidak valid.',
      });
    }

    const existingRes = await query(
      'SELECT * FROM citizen_posts WHERE post_id = $1',
      [id]
    );
    if (existingRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Postingan tidak ditemukan.',
      });
    }

    const post = existingRes.rows[0];
    if (post.user_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda hanya dapat mengubah postingan milik sendiri.',
      });
    }

    const { judul, isi } = req.body || {};
    if (judul && String(judul).trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Judul postingan minimal 5 karakter.',
      });
    }
    if (isi && String(isi).trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Isi postingan minimal 10 karakter.',
      });
    }

    // Per SRS 2.5: edited posts return to moderation queue
    const updated = await query(
      `UPDATE citizen_posts
       SET judul = COALESCE($1, judul),
           isi = COALESCE($2, isi),
           moderation_status = 'pending',
           moderated_by = NULL,
           moderation_reason = NULL,
           moderated_at = NULL,
           updated_at = NOW()
       WHERE post_id = $3
       RETURNING post_id, judul, isi, moderation_status, updated_at`,
      [
        judul ? String(judul).trim() : null,
        isi ? String(isi).trim() : null,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Postingan diperbarui dan dikirim ulang untuk moderasi.',
      data: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMyPost(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID postingan tidak valid.',
      });
    }

    const deleted = await query(
      'DELETE FROM citizen_posts WHERE post_id = $1 AND user_id = $2 RETURNING post_id',
      [id, req.user.userId]
    );
    if (deleted.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Postingan tidak ditemukan atau bukan milik Anda.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Postingan berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function listModerationQueue(req, res, next) {
  try {
    const { status = 'ALL' } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.adminScope === 'kelurahan' && req.user.villageId) {
      params.push(req.user.villageId);
      conditions.push(`p.village_id = $${params.length}`);
    } else if (req.user.adminScope === 'kecamatan' && req.user.districtId) {
      params.push(req.user.districtId);
      conditions.push(`v.district_id = $${params.length}`);
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`p.moderation_status = $${params.length}`);
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT p.post_id, p.judul, p.isi, p.moderation_status,
              p.moderation_reason, p.moderated_at, p.created_at,
              u.nama AS author_name,
              v.nama AS village_name, d.nama AS district_name,
              m.nama AS moderated_by_name
       FROM citizen_posts p
       JOIN users u ON u.user_id = p.user_id
       JOIN villages v ON v.village_id = p.village_id
       JOIN districts d ON d.district_id = v.district_id
       LEFT JOIN users m ON m.user_id = p.moderated_by
       ${where}
       ORDER BY p.created_at DESC`,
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

export async function moderatePost(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { action, reason } = req.body || {};

    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID postingan tidak valid.',
      });
    }

    const actionToStatus = {
      approve: 'approved',
      reject: 'rejected',
      hide: 'hidden',
    };
    const nextStatus = actionToStatus[action];
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: 'Aksi moderasi harus approve, reject, atau hide.',
      });
    }

    if (
      (nextStatus === 'rejected' || nextStatus === 'hidden') &&
      (!reason || !String(reason).trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Alasan wajib diisi saat menolak atau menyembunyikan postingan.',
      });
    }

    const postRes = await client.query(
      `SELECT p.*, v.district_id
       FROM citizen_posts p
       JOIN villages v ON v.village_id = p.village_id
       WHERE p.post_id = $1`,
      [id]
    );
    if (postRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Postingan tidak ditemukan.',
      });
    }

    const post = postRes.rows[0];
    if (!canAdminModeratePost(req.user, post)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin wilayah untuk memoderasi postingan ini.',
      });
    }

    await client.query('BEGIN');

    const updated = await client.query(
      `UPDATE citizen_posts
       SET moderation_status = $1,
           moderated_by = $2,
           moderation_reason = $3,
           moderated_at = NOW(),
           updated_at = NOW()
       WHERE post_id = $4
       RETURNING post_id, moderation_status, moderation_reason, moderated_at`,
      [
        nextStatus,
        req.user.userId,
        reason ? String(reason).trim() : null,
        id,
      ]
    );

    await createNotification(client, {
      userId: post.user_id,
      tipe: 'FEED_MODERATION',
      judul:
        nextStatus === 'approved'
          ? 'Postingan Anda disetujui'
          : nextStatus === 'hidden'
            ? 'Postingan Anda disembunyikan'
            : 'Postingan Anda ditolak',
      pesan:
        nextStatus === 'approved'
          ? `Postingan "${post.judul}" kini tampil di feed publik.`
          : `Postingan "${post.judul}" (${nextStatus}): ${String(reason).trim()}`,
      referenceId: id,
      io: req.app.get('io'),
    });

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'FEED_MODERATED', 'citizen_post', $2, $3)`,
      [
        req.user.userId,
        id,
        JSON.stringify({ previousStatus: post.moderation_status, nextStatus }),
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      message: `Postingan berhasil di-${action}.`,
      data: updated.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return next(err);
  } finally {
    client.release();
  }
}

export async function deleteAdminPost(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID postingan tidak valid.',
      });
    }

    const postRes = await query(
      `SELECT p.*, v.district_id
       FROM citizen_posts p
       JOIN villages v ON v.village_id = p.village_id
       WHERE p.post_id = $1`,
      [id]
    );
    if (postRes.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Postingan tidak ditemukan.',
      });
    }

    const post = postRes.rows[0];
    if (!canAdminModeratePost(req.user, post)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin wilayah menghapus postingan ini.',
      });
    }

    await query('DELETE FROM citizen_posts WHERE post_id = $1', [id]);
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, detail)
       VALUES ($1, 'FEED_DELETED', 'citizen_post', $2, $3)`,
      [req.user.userId, id, JSON.stringify({ judul: post.judul })]
    );

    return res.status(200).json({
      success: true,
      message: 'Postingan warga berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
}
