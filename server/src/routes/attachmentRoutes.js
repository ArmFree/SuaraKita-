import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, canAccessComplaint } from '../middleware/auth.js';
import { UPLOADS_DIR } from '../config/upload.js';

const router = Router();
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID lampiran tidak valid.',
      });
    }

    const result = await query(
      `SELECT a.lampiran_id, a.file_name, a.file_path, a.mime_type, a.laporan_id,
              c.user_id, c.assigned_to, c.village_id, v.district_id
       FROM attachments a
       LEFT JOIN complaints c ON c.laporan_id = a.laporan_id
       LEFT JOIN villages v ON v.village_id = c.village_id
       WHERE a.lampiran_id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lampiran tidak ditemukan.',
      });
    }

    const att = result.rows[0];
    if (att.laporan_id) {
      const allowed = canAccessComplaint(req.user, {
        user_id: att.user_id,
        assigned_to: att.assigned_to,
        village_id: att.village_id,
        district_id: att.district_id,
      });
      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki izin mengakses lampiran ini.',
        });
      }
    }

    const safeFileName = path.basename(att.file_path);
    const fullPath = path.join(UPLOADS_DIR, safeFileName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        message: 'Berkas fisik lampiran tidak ditemukan.',
      });
    }

    res.setHeader('Content-Type', att.mime_type);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${att.file_name.replace(/"/g, '')}"`
    );
    return res.sendFile(fullPath);
  } catch (err) {
    return next(err);
  }
});

export default router;
