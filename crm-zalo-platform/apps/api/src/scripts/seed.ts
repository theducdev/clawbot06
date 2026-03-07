import { db } from '../db.js';

async function run() {
  if (!db) {
    // eslint-disable-next-line no-console
    console.log('DATABASE_URL not set, skip seed');
    return;
  }

  const now = new Date();
  const iso = (d: Date) => d.toISOString();

  const customers = [
    ['c-seed-001', 'KH001', 'Công ty Minh Anh', '0901000001', 'minhanh@example.com', 'Q1, TP.HCM'],
    ['c-seed-002', 'KH002', 'Siêu thị Đại Phát', '0901000002', 'daiphat@example.com', 'Q7, TP.HCM'],
    ['c-seed-003', 'KH003', 'Nhà phân phối Hồng Hà', '0901000003', 'hongha@example.com', 'Biên Hòa'],
  ];

  for (const c of customers) {
    await db.query(
      `INSERT INTO customers(id, code, name, phone, email, address, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (code) DO NOTHING`,
      [c[0], c[1], c[2], c[3], c[4], c[5], iso(new Date(now.getTime() - 5 * 86400000)), iso(now)],
    );
  }

  await db.query(
    `INSERT INTO orders(id, order_no, customer_id, status, items_json, total_amount, paid_amount, debt_amount, created_at, updated_at)
     VALUES
     ('o-seed-001','SO-10001','c-seed-001','confirmed',$1,1100000,300000,800000,$2,$3),
     ('o-seed-002','SO-10002','c-seed-002','delivered',$4,1900000,1900000,0,$5,$6),
     ('o-seed-003','SO-10003','c-seed-003','confirmed',$7,1300000,500000,800000,$8,$9)
     ON CONFLICT (order_no) DO NOTHING`,
    [
      JSON.stringify([{ productName: 'Mực in Pro', qty: 5, unitPrice: 220000 }]), iso(new Date(now.getTime() - 7 * 86400000)), iso(now),
      JSON.stringify([{ productName: 'Máy quét QR', qty: 2, unitPrice: 950000 }]), iso(new Date(now.getTime() - 5 * 86400000)), iso(now),
      JSON.stringify([{ productName: 'Tem nhãn nhiệt', qty: 20, unitPrice: 65000 }]), iso(new Date(now.getTime() - 3 * 86400000)), iso(now),
    ],
  );

  await db.query(
    `INSERT INTO debts(id, order_id, customer_id, outstanding_amount, status, created_at, updated_at)
     VALUES
     ('d-seed-001','o-seed-001','c-seed-001',800000,'open',$1,$2),
     ('d-seed-002','o-seed-002','c-seed-002',0,'paid',$3,$4),
     ('d-seed-003','o-seed-003','c-seed-003',800000,'open',$5,$6)
     ON CONFLICT (id) DO NOTHING`,
    [iso(new Date(now.getTime() - 7 * 86400000)), iso(now), iso(new Date(now.getTime() - 5 * 86400000)), iso(now), iso(new Date(now.getTime() - 3 * 86400000)), iso(now)],
  );

  await db.query(
    `INSERT INTO payments(id, customer_id, order_id, amount, method, paid_at)
     VALUES
     ('p-seed-001','c-seed-001','o-seed-001',300000,'bank_transfer',$1),
     ('p-seed-002','c-seed-002','o-seed-002',1900000,'cash',$2),
     ('p-seed-003','c-seed-003','o-seed-003',500000,'bank_transfer',$3)
     ON CONFLICT (id) DO NOTHING`,
    [iso(new Date(now.getTime() - 6 * 86400000)), iso(new Date(now.getTime() - 4 * 86400000)), iso(new Date(now.getTime() - 2 * 86400000))],
  );

  // eslint-disable-next-line no-console
  console.log('Seed done (3 customers, 3 orders, 3 debts, 3 payments)');
}

run();
