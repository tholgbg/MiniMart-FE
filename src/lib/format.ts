export function formatVND(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function formatQty(qty: number): string {
  return qty.toLocaleString('vi-VN');
}
