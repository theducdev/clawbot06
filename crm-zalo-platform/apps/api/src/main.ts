import express from 'express';
import { z } from 'zod';
import { authGuard, roleGuard, signToken, type AuthedRequest } from './auth.js';
import { customers, debts, orders, payments, users } from './store.js';
import type { OrderItemInput, OrderStatus } from './order-types.js';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'crm-api', version: '0.1.0' });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

app.post('/api/v1/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload' });

  const user = users.find((u) => u.email === parsed.data.email && u.password === parsed.data.password);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const accessToken = signToken({ sub: user.id, email: user.email, role: user.role });
  return res.json({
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

app.get('/api/v1/customers', authGuard, roleGuard(['admin', 'sales', 'cs']), (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const data = q
    ? customers.filter((c) => [c.code, c.name, c.phone, c.email || ''].join(' ').toLowerCase().includes(q))
    : customers;
  return res.json({ items: data, total: data.length });
});

app.post('/api/v1/customers', authGuard, roleGuard(['admin', 'sales']), (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  if (customers.some((c) => c.code === parsed.data.code)) {
    return res.status(409).json({ message: 'Customer code already exists' });
  }

  const now = new Date().toISOString();
  const customer = { id: `c-${customers.length + 1}`, ...parsed.data, createdAt: now, updatedAt: now };
  customers.push(customer);
  return res.status(201).json(customer);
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

app.get('/api/v1/orders', authGuard, roleGuard(['admin', 'sales', 'accounting', 'cs']), (req, res) => {
  const status = req.query.status ? String(req.query.status) : undefined;
  const customerId = req.query.customerId ? String(req.query.customerId) : undefined;
  const data = orders.filter((o) => (!status || o.status === status) && (!customerId || o.customerId === customerId));
  return res.json({ items: data, total: data.length });
});

app.post('/api/v1/orders', authGuard, roleGuard(['admin', 'sales']), (req, res) => {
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

  orders.push(order);

  const debt = {
    id: `d-${debts.length + 1}`,
    orderId: order.id,
    customerId: order.customerId,
    outstandingAmount: order.totalAmount,
    status: 'open' as const,
    createdAt: now,
    updatedAt: now,
  };
  debts.push(debt);

  return res.status(201).json({ order, debt });
});

app.patch('/api/v1/orders/:id/status', authGuard, roleGuard(['admin', 'sales', 'cs']), (req, res) => {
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
  return res.json(order);
});

const paymentSchema = z.object({
  customerId: z.string().min(1),
  orderId: z.string().min(1),
  amount: z.number().positive(),
  method: z.enum(['cash', 'bank_transfer']),
});

app.post('/api/v1/payments', authGuard, roleGuard(['admin', 'accounting']), (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });

  const order = orders.find((o) => o.id === parsed.data.orderId && o.customerId === parsed.data.customerId);
  if (!order) return res.status(404).json({ message: 'Order not found for customer' });

  const debt = debts.find((d) => d.orderId === order.id);
  if (!debt) return res.status(404).json({ message: 'Debt record not found' });

  if (parsed.data.amount > debt.outstandingAmount) {
    return res.status(400).json({ message: 'Payment amount exceeds outstanding debt' });
  }

  const payment = {
    id: `p-${payments.length + 1}`,
    customerId: parsed.data.customerId,
    orderId: parsed.data.orderId,
    amount: parsed.data.amount,
    method: parsed.data.method,
    paidAt: new Date().toISOString(),
  };

  payments.push(payment);

  debt.outstandingAmount = Number((debt.outstandingAmount - payment.amount).toFixed(2));
  debt.status = debt.outstandingAmount <= 0 ? 'paid' : 'open';
  debt.updatedAt = new Date().toISOString();

  order.paidAmount = Number((order.paidAmount + payment.amount).toFixed(2));
  order.debtAmount = Number((order.totalAmount - order.paidAmount).toFixed(2));
  order.updatedAt = new Date().toISOString();

  if (order.debtAmount <= 0) {
    order.status = 'delivered';
  } else if (order.status === 'draft') {
    order.status = 'confirmed';
  }

  return res.status(201).json({ payment, order, debt });
});

app.get('/api/v1/debts', authGuard, roleGuard(['admin', 'accounting']), (_req, res) => {
  return res.json({ items: debts, total: debts.length });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`crm-api listening on :${port}`);
});
