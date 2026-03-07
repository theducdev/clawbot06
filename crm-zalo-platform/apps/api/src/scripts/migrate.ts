import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  // eslint-disable-next-line no-console
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const migrationDir = path.resolve(process.cwd(), '../../infra/db/migrations');
const files = fs.readdirSync(migrationDir).filter((f) => f.endsWith('.sql')).sort();

const pool = new Pool({ connectionString });

(async () => {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationDir, file), 'utf-8');
    await pool.query(sql);
    // eslint-disable-next-line no-console
    console.log(`Applied ${file}`);
  }
  await pool.end();
})();
