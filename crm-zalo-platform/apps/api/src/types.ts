export type Role = 'admin' | 'sales' | 'accounting' | 'cs';

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: Role;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthClaims {
  sub: string;
  email: string;
  role: Role;
}
