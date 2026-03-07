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

export const customers: Customer[] = [];
export const orders: Order[] = [];
export const debts: Debt[] = [];
export const payments: Payment[] = [];
