import type { Customer, User } from './types.js';
import type { Debt, Order, Payment } from './order-types.js';

export const users: User[] = [
  {
    id: 'u-admin',
    email: 'admin@techlaai.com',
    password: 'Admin@123',
    name: 'Admin',
    role: 'admin',
  },
  {
    id: 'u-sales-1',
    email: 'sales@techlaai.com',
    password: 'Sales@123',
    name: 'Sales One',
    role: 'sales',
  },
];

const now = new Date();
const iso = (d: Date) => d.toISOString();

export const customers: Customer[] = [
  { id: 'c-demo-001', code: 'KH001', name: 'Công ty Minh Anh', phone: '0901000001', email: 'minhanh@example.com', address: 'Q1, TP.HCM', createdAt: iso(new Date(now.getTime() - 8 * 86400000)), updatedAt: iso(now) },
  { id: 'c-demo-002', code: 'KH002', name: 'Siêu thị Đại Phát', phone: '0901000002', email: 'daiphat@example.com', address: 'Q7, TP.HCM', createdAt: iso(new Date(now.getTime() - 6 * 86400000)), updatedAt: iso(now) },
  { id: 'c-demo-003', code: 'KH003', name: 'Nhà phân phối Hồng Hà', phone: '0901000003', email: 'hongha@example.com', address: 'Biên Hòa', createdAt: iso(new Date(now.getTime() - 4 * 86400000)), updatedAt: iso(now) },
];

export const orders: Order[] = [
  {
    id: 'o-demo-001', orderNo: 'SO-10001', customerId: 'c-demo-001', status: 'confirmed',
    items: [{ productName: 'Mực in Pro', qty: 5, unitPrice: 220000 }],
    totalAmount: 1100000, paidAmount: 300000, debtAmount: 800000,
    createdAt: iso(new Date(now.getTime() - 7 * 86400000)), updatedAt: iso(now),
  },
  {
    id: 'o-demo-002', orderNo: 'SO-10002', customerId: 'c-demo-002', status: 'delivered',
    items: [{ productName: 'Máy quét QR', qty: 2, unitPrice: 950000 }],
    totalAmount: 1900000, paidAmount: 1900000, debtAmount: 0,
    createdAt: iso(new Date(now.getTime() - 5 * 86400000)), updatedAt: iso(now),
  },
  {
    id: 'o-demo-003', orderNo: 'SO-10003', customerId: 'c-demo-003', status: 'confirmed',
    items: [{ productName: 'Tem nhãn nhiệt', qty: 20, unitPrice: 65000 }],
    totalAmount: 1300000, paidAmount: 500000, debtAmount: 800000,
    createdAt: iso(new Date(now.getTime() - 3 * 86400000)), updatedAt: iso(now),
  },
];

export const debts: Debt[] = [
  { id: 'd-demo-001', orderId: 'o-demo-001', customerId: 'c-demo-001', outstandingAmount: 800000, status: 'open', createdAt: iso(new Date(now.getTime() - 7 * 86400000)), updatedAt: iso(now) },
  { id: 'd-demo-002', orderId: 'o-demo-002', customerId: 'c-demo-002', outstandingAmount: 0, status: 'paid', createdAt: iso(new Date(now.getTime() - 5 * 86400000)), updatedAt: iso(now) },
  { id: 'd-demo-003', orderId: 'o-demo-003', customerId: 'c-demo-003', outstandingAmount: 800000, status: 'open', createdAt: iso(new Date(now.getTime() - 3 * 86400000)), updatedAt: iso(now) },
];

export const payments: Payment[] = [
  { id: 'p-demo-001', customerId: 'c-demo-001', orderId: 'o-demo-001', amount: 300000, method: 'bank_transfer', paidAt: iso(new Date(now.getTime() - 6 * 86400000)) },
  { id: 'p-demo-002', customerId: 'c-demo-002', orderId: 'o-demo-002', amount: 1900000, method: 'cash', paidAt: iso(new Date(now.getTime() - 4 * 86400000)) },
  { id: 'p-demo-003', customerId: 'c-demo-003', orderId: 'o-demo-003', amount: 500000, method: 'bank_transfer', paidAt: iso(new Date(now.getTime() - 2 * 86400000)) },
];
