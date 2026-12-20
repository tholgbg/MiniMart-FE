import type { PaymentMethod, Product, ProductBarcode, ProductBatch } from '@/data/mockData';

export type { PaymentMethod };

export interface CartLine {
  lineKey: string;
  product: Product;
  qty: number;
  unit_name: string;
  conversion_factor: number;
  unit_price: number;
  barcode_used?: string;
  batch_id?: string;
  batch_code?: string;
  batch_expiry?: string;
  discount_percent_override: number;
  discount: number;
  note: string;
}

export interface PaymentLine {
  id: string;
  method: PaymentMethod;
  amount: number;
  transaction_ref: string;
}

export interface HeldOrder {
  label: string;
  lines: CartLine[];
  customerId: string;
}

export function getPackPrice(product: Product, barcodeObj?: ProductBarcode | null): number {
  if (barcodeObj?.sell_price_override && barcodeObj.sell_price_override > 0) {
    return barcodeObj.sell_price_override;
  }
  const factor = barcodeObj?.conversion_factor ?? 1;
  return Math.round(product.sellPrice * factor);
}

export function getEffectiveUnitPrice(line: Pick<CartLine, 'unit_price' | 'discount_percent_override'>): number {
  const pct = Math.min(100, Math.max(0, line.discount_percent_override || 0));
  return Math.round(line.unit_price * (1 - pct / 100));
}

export function getLineTotal(line: CartLine): number {
  return Math.max(0, Math.round(getEffectiveUnitPrice(line) * line.qty - line.discount));
}

export function getLineBaseQty(line: Pick<CartLine, 'qty' | 'conversion_factor'>): number {
  return Math.round(line.qty * (line.conversion_factor || 1) * 1000) / 1000;
}

export function makeLineKey(productId: string, unitName: string, batchId?: string): string {
  return `${productId}__${unitName}__${batchId ?? 'default'}`;
}

export function emptyLine(
  product: Product,
  matchedBarcode?: ProductBarcode | null,
  batch?: ProductBatch | null,
): CartLine {
  const unit_name = matchedBarcode?.unit_name ?? product.unit;
  const conversion_factor = matchedBarcode?.conversion_factor ?? 1;
  const unit_price = getPackPrice(product, matchedBarcode);
  const discount_percent_override = batch?.discount_percent_override ?? 0;

  return {
    lineKey: makeLineKey(product.id, unit_name, batch?.id),
    product,
    qty: 1,
    unit_name,
    conversion_factor,
    unit_price,
    barcode_used: matchedBarcode?.barcode ?? product.barcode,
    batch_id: batch?.id,
    batch_code: batch?.batch_code,
    batch_expiry: batch?.expiry_date,
    discount_percent_override,
    discount: 0,
    note: '',
  };
}
