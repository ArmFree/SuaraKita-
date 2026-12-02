import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

if (!env.databaseUrl) {
  console.warn(
    '[DB] DATABASE_URL is not set. Create server/.env from server/.env.example before running migrations or DB queries.'
  );
}

export const pool = new Pool({
  connectionString: env.databaseUrl || undefined,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected PostgreSQL pool error:', err.message);
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function checkDatabaseConnection() {
  if (!env.databaseUrl) {
    return { connected: false, reason: 'DATABASE_URL not configured' };
  }
  await pool.query('SELECT 1');
  return { connected: true };
}
