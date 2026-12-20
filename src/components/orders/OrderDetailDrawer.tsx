import { X, Printer, CircleDollarSign, History, ShieldAlert } from 'lucide-react';
import type { Order, Role } from '@/data/mockData';
import { formatQty, formatVND } from '@/lib/format';

const STATUS_STYLE: Record<Order['status'], string> = {
  'Hoàn tất': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Đang xử lý': 'bg-sky-50 text-sky-700 border-sky-200',
  'Chờ thanh toán': 'bg-amber-50 text-amber-700 border-amber-200',
  'Chờ duyệt hủy': 'bg-orange-50 text-orange-700 border-orange-200',
  'Đã hủy': 'bg-rose-50 text-rose-700 border-rose-200',
  'Hoàn tiền': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function OrderDetailDrawer({
  order,
  role,
  onClose,
  onRefund,
  onPrint,
}: {
  order: Order;
  role: Role;
  onClose: () => void;
  onRefund: () => void;
  onPrint: () => void;
}) {
  const isAdmin = role === 'ADMIN';
  const refundable =
    order.status === 'Hoàn tất' ||
    order.status === 'Đang xử lý' ||
    order.status === 'Chờ thanh toán' ||
    (isAdmin && order.status === 'Chờ duyệt hủy');

  const hadPayment = order.payments.some((p) => p.amount > 0);
  const actionLabel =
    order.status === 'Chờ duyệt hủy'
      ? 'Duyệt yêu cầu hủy/hoàn'
      : order.status === 'Hoàn tất' || hadPayment
        ? 'Hoàn tiền'
        : 'Hủy đơn';

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2 shrink-0">
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 tabular-nums">{order.id}</p>
            <p className="text-xs text-slate-400">{order.time} · {order.date}</p>
          </div>
          <span className={`ml-auto inline-flex px-2 py-0.5 rounded-full border text-xs ${STATUS_STYLE[order.status]}`}>
            {order.status}
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Meta */}
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            {[
              ['Khách hàng', order.customerName],
              ['Điện thoại', order.phone],
              ['Nhân viên', order.staffName],
              ['Kênh bán', order.channel],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-slate-400">{k}</dt>
                <dd className="text-slate-800 font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          {/* Items */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Sản phẩm</h3>
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex items-center justify-between px-3 py-2 text-sm">
                  <div className="min-w-0 pr-2">
                    <p className="text-slate-800 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {formatQty(item.qty)} × {formatVND(item.price)}
                      {item.conversion_factor && item.conversion_factor > 1 ? ` (×${item.conversion_factor})` : ''}
                      {item.batch_code ? ` · Lô ${item.batch_code}` : ''}
                      {item.discount_percent_override ? ` (-${item.discount_percent_override}%)` : ''}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-800 tabular-nums shrink-0">
                    {formatVND(item.qty * item.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing breakdown */}
          <div className="border border-slate-200 rounded-lg p-3 space-y-1 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Tạm tính</span>
              <span className="tabular-nums">{formatVND(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-rose-500">
                <span>Giảm giá / Voucher</span>
                <span className="tabular-nums">-{formatVND(order.discount)}</span>
              </div>
            )}
            {order.pointsUsed > 0 && (
              <div className="flex justify-between text-amber-600">
                <span>Điểm sử dụng</span>
                <span className="tabular-nums">-{formatVND(order.pointsUsed)}</span>
              </div>
            )}
            {order.pointsEarned > 0 && (
              <div className="flex justify-between text-emerald-700 text-xs">
                <span>Điểm tích lũy cộng</span>
                <span className="tabular-nums font-medium">+{order.pointsEarned} điểm</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1 border-t border-slate-100">
              <span className="font-semibold text-slate-900">Tổng cộng</span>
              <span className="text-lg font-bold text-emerald-700 tabular-nums">{formatVND(order.total)}</span>
            </div>
          </div>

          {/* Payment history */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
              <CircleDollarSign className="h-3.5 w-3.5" />
              Lịch sử thanh toán
            </h3>
            {order.payments.length === 0 ? (
              <p className="text-sm text-slate-400 border border-dashed border-slate-200 rounded-lg px-3 py-2.5">
                Chưa có giao dịch nào
              </p>
            ) : (
              <div className="space-y-1.5">
                {order.payments.map((p, i) => (
                  <div key={i} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-sm">
                    <div>
                      <p className="text-slate-800 font-medium">{p.method}</p>
                      <p className="text-[11px] text-slate-400">{p.note}</p>
                      {p.transaction_ref && (
                        <p className="text-[10px] font-mono text-sky-700 mt-0.5">Ref: {p.transaction_ref}</p>
                      )}
                    </div>
                    <span className={`font-semibold tabular-nums ${p.amount < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {p.amount < 0 ? `-${formatVND(-p.amount)}` : formatVND(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Log */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              Nhật ký đơn hàng (Audit Log)
            </h3>
            <div className="border-l-2 border-slate-100 ml-2 space-y-3 pl-4">
              {order.auditLog.map((t, i) => (
                <div key={i} className="relative">
                  <span className="absolute -left-[1.42rem] top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                  <p className="text-sm text-slate-800">{t.action}</p>
                  <p className="text-[11px] text-slate-400 tabular-nums">{t.time} · {t.actor}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t border-slate-200 p-4 space-y-2 shrink-0">
          {!isAdmin && refundable && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              Hủy / hoàn tiền cần ADMIN phê duyệt — yêu cầu của bạn sẽ chuyển sang chờ duyệt
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={onPrint}
              className="flex-1 h-10 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors text-sm flex items-center justify-center gap-2"
            >
              <Printer className="h-4 w-4" />
              In hóa đơn
            </button>
            {refundable && (
              <button
                onClick={onRefund}
                className={`flex-1 h-10 rounded-lg font-semibold transition-colors text-sm flex items-center justify-center gap-2 border ${
                  isAdmin
                    ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                    : 'bg-white text-rose-600 border-rose-300 hover:bg-rose-50'
                }`}
              >
                {actionLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
