import type { Customer } from './types.js';
import type { Debt, Order, Payment } from './order-types.js';
import { db } from './db.js';
import { customers, debts, orders, payments } from './store.js';

export const isPgEnabled = Boolean(db);

export async function listCustomers(q?: string): Promise<Customer[]> {
  if (!db) {
    if (!q) return customers;
    const keyword = q.toLowerCase();
    return customers.filter((c) => [c.code, c.name, c.phone, c.email || ''].join(' ').toLowerCase().includes(keyword));
  }
  const params: unknown[] = [];
  let sql = 'SELECT id, code, name, phone, email, address, created_at, updated_at FROM customers';
  if (q) {
    params.push(`%${q}%`);
    sql += ' WHERE code ILIKE $1 OR name ILIKE $1 OR phone ILIKE $1 OR COALESCE(email,\'\') ILIKE $1';
  }
  const rs = await db.query(sql, params);
  return rs.rows.map((r) => ({ id: r.id, code: r.code, name: r.name, phone: r.phone, email: r.email || undefined, address: r.address || undefined, createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString() }));
}

export async function createCustomer(customer: Customer): Promise<void> {
  if (!db) {
    customers.push(customer);
    return;
  }
  await db.query(
    'INSERT INTO customers(id, code, name, phone, email, address, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [customer.id, customer.code, customer.name, customer.phone, customer.email ?? null, customer.address ?? null, customer.createdAt, customer.updatedAt],
  );
}

export async function listOrders(status?: string, customerId?: string): Promise<Order[]> {
  if (!db) return orders.filter((o) => (!status || o.status === status) && (!customerId || o.customerId === customerId));
  const params: unknown[] = [];
  const where: string[] = [];
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  if (customerId) { params.push(customerId); where.push(`customer_id = $${params.length}`); }
  const rs = await db.query(`SELECT * FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC`, params);
  return rs.rows.map((r) => ({ id: r.id, orderNo: r.order_no, customerId: r.customer_id, status: r.status, items: r.items_json, totalAmount: Number(r.total_amount), paidAmount: Number(r.paid_amount), debtAmount: Number(r.debt_amount), createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString() }));
}

export async function createOrderWithDebt(order: Order, debt: Debt): Promise<void> {
  if (!db) { orders.push(order); debts.push(debt); return; }
  await db.query('BEGIN');
  try {
    await db.query('INSERT INTO orders(id, order_no, customer_id, status, items_json, total_amount, paid_amount, debt_amount, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [order.id, order.orderNo, order.customerId, order.status, JSON.stringify(order.items), order.totalAmount, order.paidAmount, order.debtAmount, order.createdAt, order.updatedAt]);
    await db.query('INSERT INTO debts(id, order_id, customer_id, outstanding_amount, status, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [debt.id, debt.orderId, debt.customerId, debt.outstandingAmount, debt.status, debt.createdAt, debt.updatedAt]);
    await db.query('COMMIT');
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  }
}

export async function listDebts(): Promise<Debt[]> {
  if (!db) return debts;
  const rs = await db.query('SELECT * FROM debts ORDER BY created_at DESC');
  return rs.rows.map((r) => ({ id: r.id, orderId: r.order_id, customerId: r.customer_id, outstandingAmount: Number(r.outstanding_amount), status: r.status, createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString() }));
}

export async function applyPayment(payment: Payment): Promise<{order: Order; debt: Debt}> {
  if (!db) {
    payments.push(payment);
    const order = orders.find((o) => o.id === payment.orderId)!;
    const debt = debts.find((d) => d.orderId === payment.orderId)!;
    debt.outstandingAmount = Number((debt.outstandingAmount - payment.amount).toFixed(2));
    debt.status = debt.outstandingAmount <= 0 ? 'paid' : 'open';
    debt.updatedAt = new Date().toISOString();
    order.paidAmount = Number((order.paidAmount + payment.amount).toFixed(2));
    order.debtAmount = Number((order.totalAmount - order.paidAmount).toFixed(2));
    order.updatedAt = new Date().toISOString();
    if (order.debtAmount <= 0) order.status = 'delivered';
    else if (order.status === 'draft') order.status = 'confirmed';
    return { order, debt };
  }

  await db.query('BEGIN');
  try {
    const or = await db.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [payment.orderId]);
    if (or.rows.length === 0) throw new Error('ORDER_NOT_FOUND');
    const dr = await db.query('SELECT * FROM debts WHERE order_id = $1 FOR UPDATE', [payment.orderId]);
    if (dr.rows.length === 0) throw new Error('DEBT_NOT_FOUND');
    const order = or.rows[0];
    const debt = dr.rows[0];
    if (Number(payment.amount) > Number(debt.outstanding_amount)) throw new Error('PAYMENT_EXCEEDS_OUTSTANDING');

    await db.query('INSERT INTO payments(id, customer_id, order_id, amount, method, paid_at) VALUES ($1,$2,$3,$4,$5,$6)', [payment.id, payment.customerId, payment.orderId, payment.amount, payment.method, payment.paidAt]);

    const newOutstanding = Number((Number(debt.outstanding_amount) - payment.amount).toFixed(2));
    const newPaid = Number((Number(order.paid_amount) + payment.amount).toFixed(2));
    const newDebtAmount = Number((Number(order.total_amount) - newPaid).toFixed(2));
    const newOrderStatus = newDebtAmount <= 0 ? 'delivered' : (order.status === 'draft' ? 'confirmed' : order.status);

    await db.query('UPDATE debts SET outstanding_amount = $1, status = $2, updated_at = NOW() WHERE id = $3', [newOutstanding, newOutstanding <= 0 ? 'paid' : 'open', debt.id]);
    await db.query('UPDATE orders SET paid_amount = $1, debt_amount = $2, status = $3, updated_at = NOW() WHERE id = $4', [newPaid, newDebtAmount, newOrderStatus, order.id]);

    const updatedOrderRs = await db.query('SELECT * FROM orders WHERE id = $1', [order.id]);
    const updatedDebtRs = await db.query('SELECT * FROM debts WHERE id = $1', [debt.id]);
    await db.query('COMMIT');

    const o = updatedOrderRs.rows[0];
    const d = updatedDebtRs.rows[0];
    return {
      order: { id: o.id, orderNo: o.order_no, customerId: o.customer_id, status: o.status, items: o.items_json, totalAmount: Number(o.total_amount), paidAmount: Number(o.paid_amount), debtAmount: Number(o.debt_amount), createdAt: o.created_at.toISOString(), updatedAt: o.updated_at.toISOString() },
      debt: { id: d.id, orderId: d.order_id, customerId: d.customer_id, outstandingAmount: Number(d.outstanding_amount), status: d.status, createdAt: d.created_at.toISOString(), updatedAt: d.updated_at.toISOString() },
    };
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  }
}
