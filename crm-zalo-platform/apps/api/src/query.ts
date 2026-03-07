import { db } from './db.js';
import { debts, orders } from './store.js';

export async function getLatestOrderByCustomer(customerId: string) {
  if (!db) {
    const list = orders.filter((o) => o.customerId === customerId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return list[0] || null;
  }
  const rs = await db.query('SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 1', [customerId]);
  if (rs.rows.length === 0) return null;
  const r = rs.rows[0];
  return {
    id: r.id,
    orderNo: r.order_no,
    customerId: r.customer_id,
    status: r.status,
    totalAmount: Number(r.total_amount),
    paidAmount: Number(r.paid_amount),
    debtAmount: Number(r.debt_amount),
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function getDebtSummaryByCustomer(customerId: string) {
  if (!db) {
    const list = debts.filter((d) => d.customerId === customerId);
    const outstanding = list.reduce((s, d) => s + d.outstandingAmount, 0);
    return { count: list.length, outstanding: Number(outstanding.toFixed(2)) };
  }
  const rs = await db.query('SELECT COUNT(*)::int AS count, COALESCE(SUM(outstanding_amount),0)::numeric AS outstanding FROM debts WHERE customer_id = $1', [customerId]);
  return { count: Number(rs.rows[0].count), outstanding: Number(rs.rows[0].outstanding) };
}
