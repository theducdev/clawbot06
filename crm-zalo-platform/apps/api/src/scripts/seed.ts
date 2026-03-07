import { db } from '../db.js';

async function run() {
  if (!db) {
    // eslint-disable-next-line no-console
    console.log('DATABASE_URL not set, skip seed');
    return;
  }

  const now = new Date().toISOString();

  await db.query(
    `INSERT INTO customers(id, code, name, phone, email, address, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (code) DO NOTHING`,
    ['c-seed-001', 'KH001', 'Cong ty A', '0900000001', 'a@example.com', 'HCM', now, now],
  );

  await db.query(
    `INSERT INTO orders(id, order_no, customer_id, status, items_json, total_amount, paid_amount, debt_amount, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (order_no) DO NOTHING`,
    ['o-seed-001', 'SO-00001', 'c-seed-001', 'confirmed', JSON.stringify([{ productName: 'SP A', qty: 2, unitPrice: 500000 }]), 1000000, 200000, 800000, now, now],
  );

  await db.query(
    `INSERT INTO debts(id, order_id, customer_id, outstanding_amount, status, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (id) DO NOTHING`,
    ['d-seed-001', 'o-seed-001', 'c-seed-001', 800000, 'open', now, now],
  );

  // eslint-disable-next-line no-console
  console.log('Seed done');
}

run();
