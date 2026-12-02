import { query } from '../config/db.js';

/**
 * Inserts a persistent in-app notification and optionally emits it via Socket.IO.
 */
export async function createNotification(
  dbClient,
  { userId, tipe, judul, pesan, referenceId = null, io = null }
) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const result = await exec(
    `INSERT INTO notifications (user_id, tipe, judul, pesan, reference_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING notif_id, user_id, tipe, judul, pesan, reference_id, read_at, created_at`,
    [userId, tipe, judul, pesan, referenceId]
  );

  const notif = result.rows[0];
  if (io && notif) {
    io.to(`user:${userId}`).emit('new_notification', notif);
  }
  return notif;
}

/**
 * Notifies Admins responsible for the complaint's incident region when a citizen submits a complaint.
 */
export async function notifyRegionAdminsOnSubmission(
  dbClient,
  { villageId, ticketNumber, laporanId, io = null }
) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const adminsRes = await exec(
    `SELECT u.user_id
     FROM users u
     JOIN villages v ON v.village_id = $1
     WHERE u.role = 'admin'
       AND u.is_active = TRUE
       AND u.notif_new_report_enabled = TRUE
       AND (
         u.admin_scope = 'kota'
         OR (u.admin_scope = 'kecamatan' AND u.district_id = v.district_id)
         OR (u.admin_scope = 'kelurahan' AND u.village_id = v.village_id)
       )`,
    [villageId]
  );

  for (const row of adminsRes.rows) {
    await createNotification(dbClient, {
      userId: row.user_id,
      tipe: 'COMPLAINT_SUBMITTED',
      judul: `Laporan baru #${ticketNumber}`,
      pesan: 'Laporan baru masuk dan menunggu verifikasi wilayah.',
      referenceId: laporanId,
      io,
    });
  }
}
