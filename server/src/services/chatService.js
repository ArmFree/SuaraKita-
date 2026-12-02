import { pool, query } from '../config/db.js';
import { canAccessComplaint } from '../middleware/auth.js';
import { createNotification } from './notificationService.js';

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getAuthorizedComplaintForChat(user, laporanId) {
  if (!UUID_RE.test(String(laporanId))) {
    const err = new Error('ID pengaduan tidak valid.');
    err.statusCode = 400;
    throw err;
  }

  const res = await query(
    `SELECT c.laporan_id, c.ticket_number, c.user_id, c.assigned_to,
            c.village_id, v.district_id
     FROM complaints c
     JOIN villages v ON v.village_id = c.village_id
     WHERE c.laporan_id = $1`,
    [laporanId]
  );

  if (res.rowCount === 0) {
    const err = new Error('Pengaduan tidak ditemukan.');
    err.statusCode = 404;
    throw err;
  }

  const complaint = res.rows[0];
  if (!canAccessComplaint(user, complaint)) {
    const err = new Error(
      'Anda tidak memiliki izin mengakses percakapan pengaduan ini.'
    );
    err.statusCode = 403;
    throw err;
  }

  return complaint;
}

export async function ensureConversation(dbClient, laporanId) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const res = await exec(
    `INSERT INTO chat_conversations (laporan_id)
     VALUES ($1)
     ON CONFLICT (laporan_id) DO UPDATE SET laporan_id = EXCLUDED.laporan_id
     RETURNING conversation_id`,
    [laporanId]
  );
  return res.rows[0].conversation_id;
}

export async function fetchConversationMessages(laporanId, currentUserId) {
  const conversationId = await ensureConversation(null, laporanId);

  // Mark incoming messages from the other party as read
  await query(
    `UPDATE chat_messages
     SET read_at = NOW()
     WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`,
    [conversationId, currentUserId]
  );

  const msgRes = await query(
    `SELECT m.chat_id, m.conversation_id, m.sender_id, m.isi, m.read_at, m.created_at,
            u.nama AS sender_name, u.role AS sender_role
     FROM chat_messages m
     JOIN users u ON u.user_id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [conversationId]
  );

  return {
    conversationId,
    messages: msgRes.rows,
  };
}

export async function persistChatMessage({ user, laporanId, isi, io = null }) {
  const text = typeof isi === 'string' ? isi.trim() : '';
  if (!text) {
    const err = new Error('Isi pesan tidak boleh kosong.');
    err.statusCode = 400;
    throw err;
  }
  if (text.length > 2000) {
    const err = new Error('Pesan maksimal 2000 karakter.');
    err.statusCode = 400;
    throw err;
  }

  const complaint = await getAuthorizedComplaintForChat(user, laporanId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const conversationId = await ensureConversation(client, laporanId);
    const insertRes = await client.query(
      `INSERT INTO chat_messages (conversation_id, sender_id, isi)
       VALUES ($1, $2, $3)
       RETURNING chat_id, conversation_id, sender_id, isi, read_at, created_at`,
      [conversationId, user.userId, text]
    );

    const saved = {
      ...insertRes.rows[0],
      sender_name: user.nama,
      sender_role: user.role,
    };

    // Notify recipient without revealing private message content (NOTIF-03)
    const recipientId =
      user.role === 'warga' ? complaint.assigned_to : complaint.user_id;

    if (recipientId && recipientId !== user.userId) {
      await createNotification(client, {
        userId: recipientId,
        tipe: 'NEW_MESSAGE',
        judul: `Pesan baru pada laporan #${complaint.ticket_number}`,
        pesan: 'Anda menerima pesan baru dalam percakapan pengaduan.',
        referenceId: laporanId,
        io,
      });
    }

    await client.query('COMMIT');

    if (io) {
      io.to(`complaint:${laporanId}`).emit('receive_message', saved);
    }

    return saved;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function markConversationRead({ user, laporanId, io = null }) {
  await getAuthorizedComplaintForChat(user, laporanId);
  const conversationId = await ensureConversation(null, laporanId);

  const updated = await query(
    `UPDATE chat_messages
     SET read_at = NOW()
     WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL
     RETURNING chat_id, read_at`,
    [conversationId, user.userId]
  );

  if (io && updated.rowCount > 0) {
    io.to(`complaint:${laporanId}`).emit('messages_read', {
      laporanId,
      readerId: user.userId,
      readAt: updated.rows[0].read_at,
    });
  }

  return updated.rows;
}
