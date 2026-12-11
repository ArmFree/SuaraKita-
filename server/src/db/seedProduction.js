import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const DEPOK_REGIONS = [
  {
    district: 'Beji',
    villages: [
      'Beji',
      'Beji Timur',
      'Kemiri Muka',
      'Kukusan',
      'Pondok Cina',
      'Tanah Baru',
    ],
  },
  {
    district: 'Bojongsari',
    villages: [
      'Bojongsari',
      'Bojongsari Baru',
      'Curug',
      'Duren Mekar',
      'Duren Seribu',
      'Pondok Petir',
      'Serua',
    ],
  },
  {
    district: 'Cilodong',
    villages: ['Cilodong', 'Jatimulya', 'Kalibaru', 'Kalimulya', 'Sukamaju'],
  },
  {
    district: 'Cimanggis',
    villages: [
      'Cisalak Pasar',
      'Curug',
      'Harjamukti',
      'Mekarsari',
      'Pasir Gunung Selatan',
      'Tugu',
    ],
  },
  {
    district: 'Cinere',
    villages: ['Cinere', 'Gandul', 'Pangkalan Jati', 'Pangkalan Jati Baru'],
  },
  {
    district: 'Cipayung',
    villages: [
      'Bojong Pondok Terong',
      'Cipayung',
      'Cipayung Jaya',
      'Pondok Jaya',
      'Ratujaya',
    ],
  },
  {
    district: 'Limo',
    villages: ['Grogol', 'Krukut', 'Limo', 'Meruyung'],
  },
  {
    district: 'Pancoran Mas',
    villages: [
      'Depok',
      'Depok Jaya',
      'Mampang',
      'Pancoran Mas',
      'Rangkapan Jaya',
      'Rangkapan Jaya Baru',
    ],
  },
  {
    district: 'Sawangan',
    villages: [
      'Bedahan',
      'Cinangka',
      'Kedaung',
      'Pasir Putih',
      'Pengasinan',
      'Sawangan',
      'Sawangan Baru',
    ],
  },
  {
    district: 'Sukmajaya',
    villages: [
      'Abadijaya',
      'Baktijaya',
      'Cisalak',
      'Mekarjaya',
      'Sukmajaya',
      'Tirtajaya',
    ],
  },
  {
    district: 'Tapos',
    villages: [
      'Cilangkap',
      'Cimpaeun',
      'Jatijajar',
      'Leuwinanggung',
      'Sukamaju Baru',
      'Sukatani',
      'Tapos',
    ],
  },
];

const INITIAL_CATEGORIES = [
  {
    nama: 'Infrastruktur / Jalan',
    deskripsi: 'Jalan rusak, trotoar, jembatan, dan fasilitas fisik umum.',
  },
  {
    nama: 'Lingkungan',
    deskripsi: 'Sampah, kebersihan, pohon, dan gangguan lingkungan.',
  },
  {
    nama: 'Penerangan Jalan',
    deskripsi: 'Lampu mati, tiang bermasalah, dan pencahayaan publik.',
  },
  {
    nama: 'Drainase',
    deskripsi: 'Saluran tersumbat, genangan, dan aliran air bermasalah.',
  },
  {
    nama: 'Fasilitas Umum',
    deskripsi: 'Taman kota, halte, dan sarana prasarana umum lainnya.',
  },
  {
    nama: 'Pelayanan Publik',
    deskripsi: 'Masukan dan kendala terkait pelayanan administrasi publik.',
  },
];

function validateEnvironmentAndRegions() {
  if (env.nodeEnv !== 'production') {
    throw new Error(
      'seedProduction.js hanya boleh dijalankan jika NODE_ENV=production.'
    );
  }

  if (process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error(
      'seedProduction.js diblokir. Set ALLOW_PRODUCTION_SEED=true untuk mengizinkan seeding production.'
    );
  }

  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  if (!demoPassword || typeof demoPassword !== 'string' || demoPassword.length < 8) {
    throw new Error(
      'SEED_DEMO_PASSWORD wajib diisi dan minimal 8 karakter.'
    );
  }

  const hasBeji = DEPOK_REGIONS.some(
    (r) => r.district === 'Beji' && r.villages.includes('Beji')
  );
  const hasKalibaru = DEPOK_REGIONS.some(
    (r) => r.district === 'Cilodong' && r.villages.includes('Kalibaru')
  );
  if (!hasBeji || !hasKalibaru) {
    throw new Error(
      'Data referensi wilayah Beji/Beji atau Cilodong/Kalibaru tidak lengkap.'
    );
  }

  return demoPassword;
}

async function runProductionSeed() {
  const demoPassword = validateEnvironmentAndRegions();
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Upsert 11 Kecamatan & 63 Kelurahan Kota Depok
    for (const region of DEPOK_REGIONS) {
      const distRes = await client.query(
        `INSERT INTO districts (nama)
         VALUES ($1)
         ON CONFLICT (nama) DO UPDATE SET nama = EXCLUDED.nama
         RETURNING district_id`,
        [region.district]
      );
      const districtId = distRes.rows[0].district_id;

      for (const villageName of region.villages) {
        await client.query(
          `INSERT INTO villages (district_id, nama)
           VALUES ($1, $2)
           ON CONFLICT (district_id, nama) DO NOTHING`,
          [districtId, villageName]
        );
      }
    }

    // Lookup wilayah akun demo sebelum insert user
    const bejiRes = await client.query(
      `SELECT v.village_id, d.district_id
       FROM villages v
       JOIN districts d ON d.district_id = v.district_id
       WHERE d.nama = 'Beji' AND v.nama = 'Beji'`
    );
    const kalibaruRes = await client.query(
      `SELECT v.village_id, d.district_id
       FROM villages v
       JOIN districts d ON d.district_id = v.district_id
       WHERE d.nama = 'Cilodong' AND v.nama = 'Kalibaru'`
    );

    if (bejiRes.rowCount === 0 || kalibaruRes.rowCount === 0) {
      throw new Error(
        'Wilayah Beji/Beji atau Cilodong/Kalibaru tidak ditemukan di database.'
      );
    }

    const bejiIds = bejiRes.rows[0];
    const kalibaruIds = kalibaruRes.rows[0];

    // 2. Upsert 6 Kategori Pengaduan
    for (const cat of INITIAL_CATEGORIES) {
      await client.query(
        `INSERT INTO complaint_categories (nama, deskripsi)
         VALUES ($1, $2)
         ON CONFLICT (nama) DO UPDATE SET deskripsi = EXCLUDED.deskripsi`,
        [cat.nama, cat.deskripsi]
      );
    }

    // 3. Upsert 3 Akun Demo Production (Admin, Petugas, Warga)
    await client.query(
      `INSERT INTO users (
         nama, email, no_telepon, password_hash, role, admin_scope, district_id, village_id, jabatan, is_active
       )
       VALUES ($1, $2, $3, $4, 'admin', 'kota', NULL, NULL, $5, TRUE)
       ON CONFLICT (email) DO UPDATE
         SET nama = EXCLUDED.nama,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role,
             admin_scope = EXCLUDED.admin_scope,
             district_id = EXCLUDED.district_id,
             village_id = EXCLUDED.village_id,
             jabatan = EXCLUDED.jabatan,
             is_active = TRUE,
             updated_at = NOW()`,
      [
        'Admin Demo',
        'admin.demo@suarakita.test',
        '081100000001',
        passwordHash,
        'Administrator Kota Depok',
      ]
    );

    await client.query(
      `INSERT INTO users (
         nama, email, no_telepon, password_hash, role, admin_scope, district_id, village_id, jabatan, is_active
       )
       VALUES ($1, $2, $3, $4, 'petugas', NULL, $5, $6, $7, TRUE)
       ON CONFLICT (email) DO UPDATE
         SET nama = EXCLUDED.nama,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role,
             admin_scope = EXCLUDED.admin_scope,
             district_id = EXCLUDED.district_id,
             village_id = EXCLUDED.village_id,
             jabatan = EXCLUDED.jabatan,
             is_active = TRUE,
             updated_at = NOW()`,
      [
        'Petugas Demo',
        'petugas.demo@suarakita.test',
        '081100000002',
        passwordHash,
        bejiIds.district_id,
        bejiIds.village_id,
        'Petugas Lapangan Kec. Beji',
      ]
    );

    await client.query(
      `INSERT INTO users (
         nama, email, no_telepon, password_hash, role, admin_scope, district_id, village_id, jabatan, is_active
       )
       VALUES ($1, $2, $3, $4, 'warga', NULL, $5, $6, NULL, TRUE)
       ON CONFLICT (email) DO UPDATE
         SET nama = EXCLUDED.nama,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role,
             admin_scope = EXCLUDED.admin_scope,
             district_id = EXCLUDED.district_id,
             village_id = EXCLUDED.village_id,
             jabatan = EXCLUDED.jabatan,
             is_active = TRUE,
             updated_at = NOW()`,
      [
        'Warga Demo',
        'warga.demo@suarakita.test',
        '081100000003',
        passwordHash,
        kalibaruIds.district_id,
        kalibaruIds.village_id,
      ]
    );

    await client.query('COMMIT');
    console.log('[Seed:Production] Production reference data & demo accounts seeded successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

runProductionSeed()
  .catch((err) => {
    console.error('[Seed:Production] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
