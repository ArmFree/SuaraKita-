import { query } from '../config/db.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function listNotifications(req, res, next) {
  try {
    const { filter = 'all', type } = req.query;
    const conditions = ['user_id = $1'];
    const params = [req.user.userId];

    if (filter === 'unread') {
      conditions.push('read_at IS NULL');
    } else if (filter === 'read') {
      conditions.push('read_at IS NOT NULL');
    }

    if (type && type !== 'ALL') {
      params.push(type);
      conditions.push(`tipe = $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const [itemsRes, unreadRes] = await Promise.all([
      query(
        `SELECT notif_id, tipe, judul, pesan, reference_id, read_at, created_at
         FROM notifications
         ${where}
         ORDER BY created_at DESC
         LIMIT 50`,
        params
      ),
      query(
        `SELECT COUNT(*)::int AS unread_count
         FROM notifications
         WHERE user_id = $1 AND read_at IS NULL`,
        [req.user.userId]
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items: itemsRes.rows,
        unreadCount: unreadRes.rows[0].unread_count,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID notifikasi tidak valid.',
      });
    }

    const result = await query(
      `UPDATE notifications
       SET read_at = COALESCE(read_at, NOW())
       WHERE notif_id = $1 AND user_id = $2
       RETURNING notif_id, read_at`,
      [id, req.user.userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notifikasi tidak ditemukan atau bukan milik Anda.',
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

export async function markAllNotificationsRead(req, res, next) {
  try {
    await query(
      `UPDATE notifications
       SET read_at = NOW()
       WHERE user_id = $1 AND read_at IS NULL`,
      [req.user.userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Semua notifikasi ditandai telah dibaca.',
    });
  } catch (err) {
    return next(err);
  }
}
