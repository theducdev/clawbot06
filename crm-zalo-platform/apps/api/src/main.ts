import express from 'express';
import { z } from 'zod';
import { authGuard, roleGuard, signToken, type AuthedRequest } from './auth.js';
import { customers, debts, orders, payments, users } from './store.js';
import type { OrderItemInput, OrderStatus } from './order-types.js';
import { applyPayment, createCustomer, createOrderWithDebt, isPgEnabled, listCustomers, listDebts, listOrders } from './persistence.js';
import { getDebtAging } from './aging.js';
import { zaloEvents } from './zalo-store.js';
import { auditFromRequest, listAudits } from './audit.js';
import { confirmVerification, getVerifiedCustomer, startVerification } from './zalo-verify.js';
import { getDebtSummaryByCustomer, getLatestOrderByCustomer } from './query.js';
import { rateLimit } from './rate-limit.js';
import { fail, ok } from './http.js';

const app = express();
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'crm-api', version: '0.1.0' });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

app.post('/api/v1/auth/login', rateLimit({ windowMs: 60_000, max: 20 }), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid payload', parsed.error.issues);

  const user = users.find((u) => u.email === parsed.data.email && u.password === parsed.data.password);
  if (!user) return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid credentials');

  const accessToken = signToken({ sub: user.id, email: user.email, role: user.role });
  return ok(res, {
    accessToken,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

app.get('/api/v1/auth/me', authGuard, (req: AuthedRequest, res) => {
  return res.json({ user: req.user });
});

const customerSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional(),
  address: z.string().optional(),
});

app.get('/api/v1/customers', authGuard, roleGuard(['admin', 'sales', 'cs']), async (req, res) => {
  const q = req.query.q ? String(req.query.q) : undefined;
  const data = await listCustomers(q);
  return res.json({ items: data, total: data.length, source: isPgEnabled ? 'postgres' : 'memory' });
});

app.post('/api/v1/customers', authGuard, roleGuard(['admin', 'sales']), async (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  if (!isPgEnabled && customers.some((c) => c.code === parsed.data.code)) {
    return res.status(409).json({ message: 'Customer code already exists' });
  }

  const now = new Date().toISOString();
  const customer = { id: `c-${Date.now()}`, ...parsed.data, createdAt: now, updatedAt: now };
  try {
    await createCustomer(customer);
    await auditFromRequest(req, 'customer.create', 'customer', customer.id, { code: customer.code, name: customer.name });
    return res.status(201).json(customer);
  } catch (e: any) {
    if (String(e?.message || '').includes('duplicate') || String(e?.code || '') === '23505') {
      return res.status(409).json({ message: 'Customer code already exists' });
    }
    return res.status(500).json({ message: 'Failed to create customer' });
  }
});

app.patch('/api/v1/customers/:id', authGuard, roleGuard(['admin', 'sales']), (req, res) => {
  const parsed = customerSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const idx = customers.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Customer not found' });

  customers[idx] = { ...customers[idx], ...parsed.data, updatedAt: new Date().toISOString() };
  return res.json(customers[idx]);
});

const orderItemSchema = z.object({
  productName: z.string().min(1),
  qty: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

const createOrderSchema = z.object({
  customerId: z.string().min(1),
  items: z.array(orderItemSchema).min(1),
});

const statusSchema = z.object({
  status: z.enum(['draft', 'confirmed', 'delivered', 'cancelled']),
});

app.get('/api/v1/orders', authGuard, roleGuard(['admin', 'sales', 'accounting', 'cs']), async (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;
  const data = await listOrders(status, customerId);
  return res.json({ items: data, total: data.length, source: isPgEnabled ? 'postgres' : 'memory' });
});

app.post('/api/v1/orders', authGuard, roleGuard(['admin', 'sales']), async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const customer = customers.find((c) => c.id === parsed.data.customerId);
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  const totalAmount = parsed.data.items.reduce((sum: number, i: OrderItemInput) => sum + i.qty * i.unitPrice, 0);
  const now = new Date().toISOString();
  const order = {
    id: `o-${orders.length + 1}`,
    orderNo: `SO-${String(orders.length + 1).padStart(5, '0')}`,
    customerId: parsed.data.customerId,
    status: 'draft' as OrderStatus,
    items: parsed.data.items,
    totalAmount,
    paidAmount: 0,
    debtAmount: totalAmount,
    createdAt: now,
    updatedAt: now,
  };

  const debt = {
    id: `d-${Date.now()}`,
    orderId: order.id,
    customerId: order.customerId,
    outstandingAmount: order.totalAmount,
    status: 'open' as const,
    createdAt: now,
    updatedAt: now,
  };

  await createOrderWithDebt(order, debt);
  await auditFromRequest(req, 'order.create', 'order', order.id, { orderNo: order.orderNo, customerId: order.customerId, totalAmount: order.totalAmount });
  return res.status(201).json({ order, debt });
});

app.patch('/api/v1/orders/:id/status', authGuard, roleGuard(['admin', 'sales', 'cs']), async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });

  const allowed: Record<OrderStatus, OrderStatus[]> = {
    draft: ['confirmed', 'cancelled'],
    confirmed: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
  };

  if (order.status !== parsed.data.status && !allowed[order.status].includes(parsed.data.status)) {
    return res.status(400).json({ message: `Invalid transition ${order.status} -> ${parsed.data.status}` });
  }

  order.status = parsed.data.status;
  order.updatedAt = new Date().toISOString();
  await auditFromRequest(req, 'order.status.update', 'order', order.id, { status: order.status });
  return res.json(order);
});

const paymentSchema = z.object({
  customerId: z.string().min(1),
  orderId: z.string().min(1),
  amount: z.number().positive(),
  method: z.enum(['cash', 'bank_transfer']),
});

app.post('/api/v1/payments', authGuard, roleGuard(['admin', 'accounting']), async (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const payment = {
    id: `p-${Date.now()}`,
    customerId: parsed.data.customerId,
    orderId: parsed.data.orderId,
    amount: parsed.data.amount,
    method: parsed.data.method,
    paidAt: new Date().toISOString(),
  };

  try {
    const { order, debt } = await applyPayment(payment);
    await auditFromRequest(req, 'payment.create', 'payment', payment.id, { orderId: payment.orderId, customerId: payment.customerId, amount: payment.amount });
    return res.status(201).json({ payment, order, debt, source: isPgEnabled ? 'postgres' : 'memory' });
  } catch (e: any) {
    const msg = String(e?.message || '');
    if (msg.includes('ORDER_NOT_FOUND')) return res.status(404).json({ message: 'Order not found for customer' });
    if (msg.includes('DEBT_NOT_FOUND')) return res.status(404).json({ message: 'Debt record not found' });
    if (msg.includes('PAYMENT_EXCEEDS_OUTSTANDING')) return res.status(400).json({ message: 'Payment amount exceeds outstanding debt' });
    return res.status(500).json({ message: 'Failed to apply payment' });
  }
});

app.get('/api/v1/debts', authGuard, roleGuard(['admin', 'accounting']), async (_req, res) => {
  const data = await listDebts();
  return res.json({ items: data, total: data.length, source: isPgEnabled ? 'postgres' : 'memory' });
});

app.get('/api/v1/dashboard/debt-aging', authGuard, roleGuard(['admin', 'accounting']), async (_req, res) => {
  const buckets = await getDebtAging();
  return res.json({ buckets, source: isPgEnabled ? 'postgres' : 'memory' });
});

app.get('/api/v1/dashboard/summary', authGuard, roleGuard(['admin', 'accounting', 'sales']), async (_req, res) => {
  const debtItems = await listDebts();
  const orderItems = await listOrders();

  const totalDebt = debtItems.reduce((s, d) => s + d.outstandingAmount, 0);
  const openDebtCount = debtItems.filter((d) => d.status === 'open').length;
  const totalOrders = orderItems.length;
  const deliveredOrders = orderItems.filter((o) => o.status === 'delivered').length;

  return res.json({
    totalDebt: Number(totalDebt.toFixed(2)),
    openDebtCount,
    totalOrders,
    deliveredOrders,
    source: isPgEnabled ? 'postgres' : 'memory',
  });
});

app.get('/api/v1/audits', authGuard, roleGuard(['admin']), async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 100;
  const items = await listAudits(Number.isFinite(limit) ? Math.max(1, Math.min(500, limit)) : 100);
  return res.json({ items, total: items.length, source: isPgEnabled ? 'postgres' : 'memory' });
});

app.get('/api/v1/webhooks/zalo', (req, res) => {
  const mode = String(req.query['hub.mode'] || '');
  const verifyToken = String(req.query['hub.verify_token'] || '');
  const challenge = String(req.query['hub.challenge'] || '');
  const expected = process.env.ZALO_VERIFY_TOKEN || 'dev-zalo-verify-token';

  if (mode === 'subscribe' && verifyToken === expected) {
    return res.status(200).send(challenge || 'ok');
  }
  return res.status(403).json({ message: 'Webhook verification failed' });
});

app.post('/api/v1/webhooks/zalo', rateLimit({ windowMs: 60_000, max: 120 }), (req, res) => {
  const event = {
    id: `ze-${Date.now()}`,
    receivedAt: new Date().toISOString(),
    payload: req.body,
  };
  zaloEvents.push(event);
  return ok(res, { received: true, eventId: event.id });
});

const zaloVerifyStartSchema = z.object({
  zaloUserId: z.string().min(3),
  customerId: z.string().min(1),
});

app.post('/api/v1/zalo/verify/start', authGuard, roleGuard(['admin', 'cs']), async (req, res) => {
  const parsed = zaloVerifyStartSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const customerList = await listCustomers();
  const customer = customerList.find((c) => c.id === parsed.data.customerId);
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  const result = startVerification(parsed.data.zaloUserId, parsed.data.customerId);
  await auditFromRequest(req, 'zalo.verify.start', 'zalo_verify', parsed.data.zaloUserId, { customerId: parsed.data.customerId });
  return res.json({ started: true, ...result });
});

const zaloVerifyConfirmSchema = z.object({
  zaloUserId: z.string().min(3),
  otp: z.string().length(6),
});

app.post('/api/v1/zalo/verify/confirm', rateLimit({ windowMs: 60_000, max: 30 }), (req, res) => {
  const parsed = zaloVerifyConfirmSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'INVALID_PAYLOAD', 'Invalid payload', parsed.error.issues);

  const result = confirmVerification(parsed.data.zaloUserId, parsed.data.otp);
  if (!result.ok) return fail(res, 400, 'VERIFY_FAILED', 'Verification failed', { reason: result.reason });
  return ok(res, { verified: true });
});

app.get('/api/v1/zalo/lookup/order-latest', async (req, res) => {
  const zaloUserId = String(req.query.zaloUserId || '');
  if (!zaloUserId) return res.status(400).json({ message: 'zaloUserId is required' });

  const customerId = getVerifiedCustomer(zaloUserId);
  if (!customerId) return res.status(403).json({ message: 'Not verified' });

  const order = await getLatestOrderByCustomer(customerId);
  return res.json({ verified: true, customerId, order });
});

app.get('/api/v1/zalo/lookup/debt-summary', async (req, res) => {
  const zaloUserId = String(req.query.zaloUserId || '');
  if (!zaloUserId) return res.status(400).json({ message: 'zaloUserId is required' });

  const customerId = getVerifiedCustomer(zaloUserId);
  if (!customerId) return res.status(403).json({ message: 'Not verified' });

  const debt = await getDebtSummaryByCustomer(customerId);
  return res.json({ verified: true, customerId, debt });
});

app.get('/api/v1/zalo/events', authGuard, roleGuard(['admin', 'cs']), (_req, res) => {
  return res.json({ items: zaloEvents.slice(-100).reverse(), total: zaloEvents.length });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`crm-api listening on :${port}`);
});
