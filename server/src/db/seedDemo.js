
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD;

if (!DEMO_PASSWORD) {
  throw new Error('SEED_DEMO_PASSWORD belum diatur di server/.env');
}

async function runDemoSeed() {
  if (env.nodeEnv === 'production') {
    throw new Error('Demo seed tidak boleh dijalankan di production.');
  }

  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Cari lokasi untuk akun Petugas dan Warga.
    const bejiResult = await client.query(
      `SELECT d.district_id, v.village_id
       FROM districts d
       JOIN villages v ON v.district_id = d.district_id
       WHERE LOWER(d.nama) = 'beji'
         AND LOWER(v.nama) = 'beji'
       LIMIT 1`
    );

    const cilodongResult = await client.query(
      `SELECT d.district_id, v.village_id
       FROM districts d
       JOIN villages v ON v.district_id = d.district_id
       WHERE LOWER(d.nama) = 'cilodong'
         AND LOWER(v.nama) = 'kalibaru'
       LIMIT 1`
    );

    if (!bejiResult.rows.length || !cilodongResult.rows.length) {
      throw new Error(
        'Data wilayah Beji atau Cilodong/Kalibaru tidak ditemukan. Jalankan seed utama terlebih dahulu.'
      );
    }

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const accounts = [
      {
        nama: 'Admin Demo',
        email: 'admin.demo@suarakita.test',
        role: 'admin',
        adminScope: 'kota',
        jabatan: 'Administrator Demo',
        districtId: null,
        villageId: null,
      },
      {
        nama: 'Petugas Demo',
        email: 'petugas.demo@suarakita.test',
        role: 'petugas',
        adminScope: null,
        jabatan: 'Petugas Demo',
        districtId: bejiResult.rows[0].district_id,
        villageId: bejiResult.rows[0].village_id,
      },
      {
        nama: 'Warga Demo',
        email: 'warga.demo@suarakita.test',
        role: 'warga',
        adminScope: null,
        jabatan: null,
        districtId: cilodongResult.rows[0].district_id,
        villageId: cilodongResult.rows[0].village_id,
      },
    ];

    for (const account of accounts) {
      await client.query(
        `INSERT INTO users (
          nama,
          email,
          no_telepon,
          password_hash,
          role,
          admin_scope,
          jabatan,
          district_id,
          village_id
        )
        VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (email)
        DO UPDATE SET
          nama = EXCLUDED.nama,
          password_hash = EXCLUDED.password_hash,
          role = EXCLUDED.role,
          admin_scope = EXCLUDED.admin_scope,
          jabatan = EXCLUDED.jabatan,
          district_id = EXCLUDED.district_id,
          village_id = EXCLUDED.village_id`,
        [
          account.nama,
          account.email,
          passwordHash,
          account.role,
          account.adminScope,
          account.jabatan,
          account.districtId,
          account.villageId,
        ]
      );

      console.log(`[Demo Seed] Akun ${account.role} berhasil disiapkan.`);
    }

    await client.query('COMMIT');
    console.log('[Demo Seed] Semua akun demo berhasil dibuat.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Demo Seed] Gagal:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runDemoSeed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
