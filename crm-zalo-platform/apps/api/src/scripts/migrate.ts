import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  // eslint-disable-next-line no-console
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const sqlPath = path.resolve(process.cwd(), '../../infra/db/migrations/001_init.sql');
const sql = fs.readFileSync(sqlPath, 'utf-8');

const pool = new Pool({ connectionString });

(async () => {
  await pool.query(sql);
  await pool.end();
  // eslint-disable-next-line no-console
  console.log('Migration 001_init.sql applied');
})();
