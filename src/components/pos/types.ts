import type { Product, PaymentMethod } from '@/data/mockData';

export type { PaymentMethod };

export interface CartLine {
  product: Product;
  qty: number;
  discount: number;
  note: string;
}

export interface HeldOrder {
  label: string;
  lines: CartLine[];
  customerId: string;
}

export function emptyLine(product: Product): CartLine {
  return { product, qty: 1, discount: 0, note: '' };
}
