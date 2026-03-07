export type OrderStatus = 'draft' | 'confirmed' | 'delivered' | 'cancelled';

export interface OrderItemInput {
  productName: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNo: string;
  customerId: string;
  status: OrderStatus;
  items: OrderItemInput[];
  totalAmount: number;
  paidAmount: number;
  debtAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Debt {
  id: string;
  orderId: string;
  customerId: string;
  outstandingAmount: number;
  status: 'open' | 'paid';
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  orderId: string;
  amount: number;
  method: 'cash' | 'bank_transfer';
  paidAt: string;
}
