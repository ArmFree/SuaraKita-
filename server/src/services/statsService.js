import { query } from '../config/db.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function buildComplaintScopeAndFilters(user, queryParams = {}) {
  const conditions = [`c.status <> 'Draft'`];
  const params = [];

  // Role & incident-region access control
  if (user.role === 'petugas') {
    params.push(user.userId);
    conditions.push(`c.assigned_to = $${params.length}`);
    if (user.districtId) {
      params.push(user.districtId);
      conditions.push(`v.district_id = $${params.length}`);
    }
  } else if (user.role === 'admin') {
    if (user.adminScope === 'kelurahan' && user.villageId) {
      params.push(user.villageId);
      conditions.push(`c.village_id = $${params.length}`);
    } else if (user.adminScope === 'kecamatan' && user.districtId) {
      params.push(user.districtId);
      conditions.push(`v.district_id = $${params.length}`);
    }
  }

  const {
    start_date: startDate,
    end_date: endDate,
    status,
    kategori_id: kategoriId,
    district_id: districtId,
    village_id: villageId,
  } = queryParams;

  if (startDate) {
    if (!DATE_RE.test(String(startDate))) {
      const err = new Error('Format start_date harus YYYY-MM-DD.');
      err.statusCode = 400;
      throw err;
    }
    params.push(startDate);
    conditions.push(`c.created_at >= ($${params.length}::date)`);
  }

  if (endDate) {
    if (!DATE_RE.test(String(endDate))) {
      const err = new Error('Format end_date harus YYYY-MM-DD.');
      err.statusCode = 400;
      throw err;
    }
    params.push(endDate);
    conditions.push(
      `c.created_at < ($${params.length}::date + INTERVAL '1 day')`
    );
  }

  if (status && status !== 'ALL') {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }

  if (kategoriId) {
    if (!UUID_RE.test(String(kategoriId))) {
      const err = new Error('Parameter kategori_id tidak valid.');
      err.statusCode = 400;
      throw err;
    }
    params.push(kategoriId);
    conditions.push(`c.kategori_id = $${params.length}`);
  }

  if (districtId) {
    if (!UUID_RE.test(String(districtId))) {
      const err = new Error('Parameter district_id tidak valid.');
      err.statusCode = 400;
      throw err;
    }
    params.push(districtId);
    conditions.push(`v.district_id = $${params.length}`);
  }

  if (villageId) {
    if (!UUID_RE.test(String(villageId))) {
      const err = new Error('Parameter village_id tidak valid.');
      err.statusCode = 400;
      throw err;
    }
    params.push(villageId);
    conditions.push(`c.village_id = $${params.length}`);
  }

  return {
    whereClause: `WHERE ${conditions.join(' AND ')}`,
    params,
    appliedFilters: {
      startDate: startDate || null,
      endDate: endDate || null,
      status: status || 'ALL',
      kategoriId: kategoriId || null,
      districtId: districtId || null,
      villageId: villageId || null,
    },
  };
}

export async function fetchComplaintStatistics(user, queryParams = {}) {
  const { whereClause, params, appliedFilters } =
    buildComplaintScopeAndFilters(user, queryParams);

  const [summaryRes, trendRes, categoryRes] = await Promise.all([
    query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE c.status = 'Diajukan')::int AS pending_verification,
         COUNT(*) FILTER (WHERE c.status = 'Diverifikasi')::int AS verified,
         COUNT(*) FILTER (WHERE c.status = 'Diproses')::int AS in_progress,
         COUNT(*) FILTER (WHERE c.status = 'Membutuhkan Informasi')::int AS needs_info,
         COUNT(*) FILTER (WHERE c.status = 'Selesai')::int AS completed,
         COUNT(*) FILTER (WHERE c.status = 'Ditolak')::int AS rejected,
         ROUND(
           AVG(EXTRACT(EPOCH FROM (c.updated_at - c.created_at)) / 3600.0)
           FILTER (WHERE c.status = 'Selesai')::numeric,
           1
         ) AS avg_resolution_hours
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       ${whereClause}`,
      params
    ),
    query(
      `SELECT
         TO_CHAR(c.created_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS date_key,
         COUNT(*) FILTER (WHERE c.status = 'Diproses')::int AS proses,
         COUNT(*) FILTER (WHERE c.status IN ('Diajukan', 'Diverifikasi'))::int AS verifikasi,
         COUNT(*) FILTER (WHERE c.status = 'Selesai')::int AS selesai,
         COUNT(*) FILTER (WHERE c.status IN ('Ditolak', 'Membutuhkan Informasi'))::int AS lainnya
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       ${whereClause}
       GROUP BY date_key
       ORDER BY date_key ASC
       LIMIT 14`,
      params
    ),
    query(
      `SELECT
         cat.nama AS category_name,
         COUNT(*)::int AS total
       FROM complaints c
       JOIN villages v ON v.village_id = c.village_id
       JOIN complaint_categories cat ON cat.kategori_id = c.kategori_id
       ${whereClause}
       GROUP BY cat.nama
       ORDER BY total DESC`,
      params
    ),
  ]);

  const s = summaryRes.rows[0];
  const completionRate =
    s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;

  return {
    summary: {
      ...s,
      avg_resolution_hours: s.avg_resolution_hours
        ? Number(s.avg_resolution_hours)
        : 0,
      completion_rate: completionRate,
    },
    trend: trendRes.rows,
    categoryBreakdown: categoryRes.rows,
    appliedFilters,
  };
}

export async function fetchActionQueue(user, limit = 10) {
  const { whereClause, params } = buildComplaintScopeAndFilters(user, {});
  const result = await query(
    `SELECT c.laporan_id, c.ticket_number, c.judul, c.status, c.lokasi,
            c.created_at, cat.nama AS category_name,
            v.nama AS village_name, d.nama AS district_name,
            u.nama AS reporter_name
     FROM complaints c
     JOIN villages v ON v.village_id = c.village_id
     JOIN districts d ON d.district_id = v.district_id
     JOIN complaint_categories cat ON cat.kategori_id = c.kategori_id
     JOIN users u ON u.user_id = c.user_id
     ${whereClause}
       AND c.status IN ('Diajukan', 'Diverifikasi', 'Diproses', 'Membutuhkan Informasi')
     ORDER BY c.created_at DESC
     LIMIT $${params.length + 1}`,
    [...params, limit]
  );
  return result.rows;
}

export async function fetchExportableComplaints(user, queryParams = {}) {
  const { whereClause, params, appliedFilters } =
    buildComplaintScopeAndFilters(user, queryParams);

  const result = await query(
    `SELECT c.ticket_number, c.judul, c.status, c.lokasi, c.created_at, c.updated_at,
            cat.nama AS category_name,
            v.nama AS village_name, d.nama AS district_name,
            u.nama AS reporter_name,
            o.nama AS assigned_officer_name
     FROM complaints c
     JOIN villages v ON v.village_id = c.village_id
     JOIN districts d ON d.district_id = v.district_id
     JOIN complaint_categories cat ON cat.kategori_id = c.kategori_id
     JOIN users u ON u.user_id = c.user_id
     LEFT JOIN users o ON o.user_id = c.assigned_to
     ${whereClause}
     ORDER BY c.created_at DESC
     LIMIT 2000`,
    params
  );

  return { rows: result.rows, appliedFilters };
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
