import { Router } from 'express';
import { query } from '../config/db.js';

const router = Router();
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

router.get('/districts', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT district_id, nama
       FROM districts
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
});

router.get('/villages', async (req, res, next) => {
  try {
    const { district_id: districtId } = req.query;
    if (!districtId || !UUID_RE.test(String(districtId))) {
      return res.status(400).json({
        success: false,
        message: 'Parameter district_id tidak valid.',
      });
    }

    const result = await query(
      `SELECT village_id, district_id, nama
       FROM villages
       WHERE district_id = $1 AND is_active = TRUE
       ORDER BY nama ASC`,
      [districtId]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
