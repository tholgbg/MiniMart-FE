import { useState } from 'react';
import { X, Printer, Download, CheckCircle2, Store } from 'lucide-react';
import { getEffectiveUnitPrice, getLineTotal, type CartLine, type PaymentMethod } from './types';
import { DEFAULT_SETTINGS, STORE_NAME, type Customer, type OrderPaymentRecord, type StoreSettings } from '@/data/mockData';
import { formatQty, formatVND } from '@/lib/format';

export interface ReceiptData {
  orderId: string;
  lines: CartLine[];
  customer: Customer;
  subtotal: number;
  discountTotal: number;
  pointsUsed: number;
  pointsEarned: number;
  total: number;
  method: PaymentMethod;
  payments?: OrderPaymentRecord[];
  cashReceived: number;
  change: number;
  cashier: string;
  time: string;
  settings?: StoreSettings | null;
}

export default function ReceiptModal({
  data,
  onClose,
}: {
  data: ReceiptData;
  onClose: () => void;
}) {
  const [done, setDone] = useState(false);
  const st = data.settings ?? DEFAULT_SETTINGS;
  const paymentRows = data.payments && data.payments.length > 0 ? data.payments : null;

  function handlePrint() {
    window.print();
    setDone(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Xem trước hóa đơn</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 p-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 text-[13px] leading-relaxed">
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Store className="h-4 w-4 text-slate-600" />
                <p className="font-bold text-slate-900">{st.name || STORE_NAME}</p>
              </div>
              <p className="text-[11px] text-slate-400">{st.address}</p>
              <p className="text-[11px] text-slate-400">Hotline: {st.phone}</p>
              <p className="text-[11px] font-semibold text-slate-700 mt-1">{st.invoiceHeader}</p>
            </div>

            {/* Meta */}
            <div className="py-2.5 space-y-0.5 text-slate-600 border-b border-dashed border-slate-300">
              <div className="flex justify-between">
                <span>Số HĐ</span>
                <span className="font-semibold text-slate-900 tabular-nums">{data.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span>Thu ngân</span>
                <span>{data.cashier}</span>
              </div>
              <div className="flex justify-between">
                <span>Thời gian</span>
                <span className="tabular-nums">{data.time}</span>
              </div>
              <div className="flex justify-between">
                <span>Khách hàng</span>
                <span>{data.customer.name}</span>
              </div>
            </div>

            {/* Lines */}
            <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1.5">
              {data.lines.map((l) => {
                const effPrice = getEffectiveUnitPrice(l);
                const lineTotal = getLineTotal(l);
                return (
                  <div key={l.lineKey}>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-800 truncate">
                        {l.product.name}
                        {l.unit_name !== l.product.unit ? ` (${l.unit_name})` : ''}
                      </span>
                      <span className="tabular-nums text-slate-700 shrink-0">
                        {formatQty(l.qty)} × {formatVND(effPrice)}
                      </span>
                    </div>
                    <div className="flex justify-between text-right gap-2">
                      <span className="text-[11px] text-slate-400 truncate text-left">
                        {l.batch_code ? `Lô ${l.batch_code}` : ''}
                        {l.discount_percent_override > 0 ? ` (-${l.discount_percent_override}%)` : ''}
                        {l.discount > 0 ? ` · Giảm ${formatVND(l.discount)}` : ''}
                        {l.note ? ` · ${l.note}` : ''}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums ml-auto">
                        {formatVND(lineTotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Totals */}
            <div className="py-2.5 space-y-1 border-b border-dashed border-slate-300">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVND(data.subtotal)}</span>
              </div>
              {data.discountTotal > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Giảm giá / Voucher</span>
                  <span className="tabular-nums">-{formatVND(data.discountTotal)}</span>
                </div>
              )}
              {data.pointsUsed > 0 && (
                <div className="flex justify-between text-amber-600">
                  <span>Điểm sử dụng</span>
                  <span className="tabular-nums">-{formatVND(data.pointsUsed)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-1">
                <span className="font-bold text-slate-900">TỔNG THANH TOÁN</span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">{formatVND(data.total)}</span>
              </div>
            </div>

            {/* Payment breakdown (order_payments) */}
            <div className="py-2.5 space-y-1 text-slate-600">
              {paymentRows ? (
                <>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                    Chi tiết thanh toán ({paymentRows.length} dòng)
                  </p>
                  {paymentRows.map((p, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>{p.method}</span>
                        <span className="tabular-nums font-medium text-slate-800">{formatVND(p.amount)}</span>
                      </div>
                      {p.transaction_ref && (
                        <p className="text-[10px] font-mono text-sky-700">Ref: {p.transaction_ref}</p>
                      )}
                    </div>
                  ))}
                  {data.change > 0 && (
                    <div className="flex justify-between font-semibold text-slate-900 pt-1 border-t border-dashed border-slate-200">
                      <span>Tiền thối lại</span>
                      <span className="tabular-nums">{formatVND(data.change)}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex justify-between">
                  <span>Thanh toán</span>
                  <span>{data.method}</span>
                </div>
              )}
              {data.pointsEarned > 0 && (
                <div className="flex justify-between text-amber-700 text-xs pt-1">
                  <span>Điểm tích lũy cộng thêm</span>
                  <span className="font-semibold tabular-nums">+{data.pointsEarned} điểm</span>
                </div>
              )}
            </div>

            <p className="text-center text-[11px] text-slate-400 border-t border-dashed border-slate-300 pt-2.5">
              {st.invoiceFooter}
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 flex gap-2">
          <button
            onClick={handlePrint}
            className="flex-1 h-11 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
          >
            <Printer className="h-4 w-4" />
            In hóa đơn
          </button>
          <button
            onClick={() => setDone(true)}
            className="h-11 px-4 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Tải xuống
          </button>
        </div>

        {done && (
          <div className="mx-4 mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Đã xử lý hóa đơn — đơn hàng được ghi nhận
          </div>
        )}
      </div>
    </div>
  );
}
