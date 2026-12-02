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

const PLACEHOLDER_EMERGENCY_CONTACTS = [
  {
    nama: 'Layanan Kepolisian (Placeholder - Belum Diverifikasi)',
    nomor_telepon: '000-0000-0001 (Placeholder)',
    deskripsi:
      'Placeholder kontak kepolisian. Wajib diganti nomor resmi terverifikasi sebelum diaktifkan.',
    kategori: 'Polisi',
  },
  {
    nama: 'Layanan Ambulans (Placeholder - Belum Diverifikasi)',
    nomor_telepon: '000-0000-0002 (Placeholder)',
    deskripsi:
      'Placeholder kontak ambulans. Wajib diganti nomor resmi terverifikasi sebelum diaktifkan.',
    kategori: 'Ambulans',
  },
  {
    nama: 'Pemadam Kebakaran (Placeholder - Belum Diverifikasi)',
    nomor_telepon: '000-0000-0003 (Placeholder)',
    deskripsi:
      'Placeholder kontak pemadam kebakaran. Wajib diganti nomor resmi terverifikasi sebelum diaktifkan.',
    kategori: 'Pemadam Kebakaran',
  },
];

async function runSeed() {
  if (!env.databaseUrl) {
    console.error(
      '[Seed] DATABASE_URL is missing. Copy server/.env.example to server/.env and configure PostgreSQL.'
    );
    process.exit(1);
  }

  if (env.nodeEnv === 'production') {
    console.error('[Seed] Refusing to run development seed in production mode.');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Seed Districts & Villages (11 Kecamatan, 63 Kelurahan in Depok)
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

    // Lookup specific regions for dev users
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

    const bejiIds = bejiRes.rows[0];
    const kalibaruIds = kalibaruRes.rows[0];

    // 2. Seed Complaint Categories
    for (const cat of INITIAL_CATEGORIES) {
      await client.query(
        `INSERT INTO complaint_categories (nama, deskripsi)
         VALUES ($1, $2)
         ON CONFLICT (nama) DO NOTHING`,
        [cat.nama, cat.deskripsi]
      );
    }

    // 3. Seed Development Users (Admin, Petugas, Warga)
    const isDevSeed = env.nodeEnv !== 'production';
    const adminPass = process.env.SEED_ADMIN_PASSWORD || 'DevAdmin123!';
    const officerPass = process.env.SEED_OFFICER_PASSWORD || 'DevPetugas123!';
    const citizenPass = process.env.SEED_CITIZEN_PASSWORD || 'DevWarga123!';

    const [adminHash, officerHash, citizenHash] = await Promise.all([
      bcrypt.hash(adminPass, 10),
      bcrypt.hash(officerPass, 10),
      bcrypt.hash(citizenPass, 10),
    ]);

    const adminInsert = await client.query(
      `INSERT INTO users (nama, email, no_telepon, password_hash, role, admin_scope, jabatan)
       VALUES ($1, $2, $3, $4, 'admin', 'kota', $5)
       ON CONFLICT (email) DO UPDATE
         SET nama = EXCLUDED.nama,
             password_hash = CASE WHEN $6 THEN EXCLUDED.password_hash ELSE users.password_hash END,
             updated_at = NOW()
       RETURNING user_id`,
      [
        'Dito Kusuma',
        'dito.admin@suarakita.example',
        '081355001200',
        adminHash,
        'Administrator Kota Depok',
        isDevSeed,
      ]
    );
    const adminUserId = adminInsert.rows[0].user_id;

    await client.query(
      `INSERT INTO users (nama, email, no_telepon, password_hash, role, district_id, village_id, jabatan)
       VALUES ($1, $2, $3, $4, 'petugas', $5, $6, $7)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = CASE WHEN $8 THEN EXCLUDED.password_hash ELSE users.password_hash END,
             updated_at = NOW()`,
      [
        'Budi Santoso',
        'budi.petugas@suarakita.example',
        '081288004411',
        officerHash,
        bejiIds.district_id,
        bejiIds.village_id,
        'Petugas Teknis Lapangan',
        isDevSeed,
      ]
    );

    await client.query(
      `INSERT INTO users (nama, email, no_telepon, password_hash, role, district_id, village_id)
       VALUES ($1, $2, $3, $4, 'warga', $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      [
        'Prabroro',
        'prabroro@suarakita.example',
        '082321294437',
        citizenHash,
        kalibaruIds.district_id,
        kalibaruIds.village_id,
      ]
    );

    // 4. Seed Inactive & Unverified Placeholder Emergency Contacts (only if table is empty)
    const existingEmg = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM emergency_contacts'
    );
    if (existingEmg.rows[0].cnt === 0) {
      for (const emg of PLACEHOLDER_EMERGENCY_CONTACTS) {
        await client.query(
          `INSERT INTO emergency_contacts
            (nama, nomor_telepon, deskripsi, kategori, is_verified, is_active, created_by)
           VALUES ($1, $2, $3, $4, FALSE, FALSE, $5)`,
          [emg.nama, emg.nomor_telepon, emg.deskripsi, emg.kategori, adminUserId]
        );
      }
    }

    await client.query('COMMIT');
    console.log('[Seed] Development seed completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('[Seed] Seed failed:', err.message);
  process.exit(1);
});
