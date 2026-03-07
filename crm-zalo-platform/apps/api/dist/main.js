import express from 'express';
import { z } from 'zod';
import { authGuard, roleGuard, signToken } from './auth.js';
import { customers, users } from './store.js';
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
    if (!parsed.success)
        return res.status(400).json({ message: 'Invalid payload' });
    const user = users.find((u) => u.email === parsed.data.email && u.password === parsed.data.password);
    if (!user)
        return res.status(401).json({ message: 'Invalid credentials' });
    const accessToken = signToken({ sub: user.id, email: user.email, role: user.role });
    return res.json({
        accessToken,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
});
app.get('/api/v1/auth/me', authGuard, (req, res) => {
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
    if (!parsed.success)
        return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });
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
    if (!parsed.success)
        return res.status(400).json({ message: 'Invalid payload', issues: parsed.error.issues });
    const idx = customers.findIndex((c) => c.id === req.params.id);
    if (idx === -1)
        return res.status(404).json({ message: 'Customer not found' });
    customers[idx] = { ...customers[idx], ...parsed.data, updatedAt: new Date().toISOString() };
    return res.json(customers[idx]);
});
const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`crm-api listening on :${port}`);
});
