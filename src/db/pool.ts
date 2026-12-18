import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import { env } from '../config/env';

let pool: Pool | null = null;
let dbReady = false;

export function getPool(): Pool | null {
  if (!env.databaseUrl) {
    return null;
  }
  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      ssl: env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export function isDatabaseConnected(): boolean {
  return dbReady;
}

/**
 * Connects to PostgreSQL (when DATABASE_URL is set) and runs the baseline schema idempotently.
 */
export async function initDatabase(): Promise<boolean> {
  const activePool = getPool();
  if (!activePool) {
    dbReady = false;
    return false;
  }

  try {
    const schemaPath = path.resolve(__dirname, '../../sql/001_init.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await activePool.query(sql);
    dbReady = true;
    return true;
  } catch (err) {
    dbReady = false;
    console.warn('[db] PostgreSQL initialization skipped/failed:', (err as Error).message);
    return false;
  }
}
