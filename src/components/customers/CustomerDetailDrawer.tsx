import { useEffect, useState } from 'react';
import { X, Star, Plus, MinusCircle, Pencil, ReceiptText, Wallet } from 'lucide-react';
import type { Customer, Order } from '@/data/mockData';
import { getCustomerPurchaseHistory } from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import { EmptyState, InlineSpinner } from '@/components/AsyncState';

const STATUS_STYLE: Record<Order['status'], string> = {
  'Hoàn tất': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Đang xử lý': 'bg-sky-50 text-sky-700 border-sky-200',
  'Chờ thanh toán': 'bg-amber-50 text-amber-700 border-amber-200',
  'Chờ duyệt hủy': 'bg-orange-50 text-orange-700 border-orange-200',
  'Đã hủy': 'bg-rose-50 text-rose-700 border-rose-200',
  'Hoàn tiền': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function CustomerDetailDrawer({
  customer,
  onClose,
  onAdjustPoints,
  onEdit,
}: {
  customer: Customer;
  onClose: () => void;
  onAdjustPoints: (mode: 'add' | 'subtract') => void;
  onEdit: () => void;
}) {
  const [purchases, setPurchases] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getCustomerPurchaseHistory(customer.id)
      .then((list) => {
        if (alive) setPurchases(list);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [customer.id]);

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3 shrink-0">
          <span className="h-11 w-11 rounded-full bg-slate-800 text-white text-sm font-semibold flex items-center justify-center shrink-0">
            {customer.name.split(' ').map((w) => w[0]).slice(-2).join('')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 truncate">{customer.name}</p>
            <p className="text-xs text-slate-400 tabular-nums">{customer.id} · {customer.phone}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Profile summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-3">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-amber-500" />
                Điểm tích lũy
              </p>
              <p className="text-lg font-bold text-amber-700 tabular-nums mt-0.5">
                {customer.points.toLocaleString('vi-VN')}
              </p>
            </div>
            <div className="border border-emerald-200 bg-emerald-50/60 rounded-xl p-3">
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                Tổng chi tiêu
              </p>
              <p className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">{formatVND(customer.totalSpent)}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            {[
              ['Hạng thành viên', customer.tier],
              ['Số đơn hàng', `${customer.orders} đơn`],
              ['Lần mua gần nhất', customer.lastPurchase],
              ['Công nợ', `${customer.debt > 0 ? formatVND(customer.debt) : 'Không có'} / ${formatVND(customer.credit_limit)}`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-slate-400">{k}</dt>
                <dd className={`font-medium tabular-nums ${k === 'Công nợ' && customer.debt > 0 ? 'text-rose-600' : 'text-slate-800'}`}>{v}</dd>
              </div>
            ))}
          </dl>

          {/* Points actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAdjustPoints('add')}
              className="h-9 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm font-medium hover:bg-emerald-100 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Cộng điểm
            </button>
            <button
              onClick={() => onAdjustPoints('subtract')}
              className="h-9 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100 flex items-center justify-center gap-1.5 transition-colors"
            >
              <MinusCircle className="h-4 w-4" />
              Trừ điểm
            </button>
          </div>

          {/* Purchase history */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
              <ReceiptText className="h-3.5 w-3.5" />
              Lịch sử mua hàng
            </h3>
            {loading ? (
              <InlineSpinner label="Đang tải lịch sử mua hàng..." />
            ) : purchases.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-lg">
                <EmptyState title="Chưa có đơn hàng nào được ghi nhận" />
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
                      <th className="px-3 py-2 font-medium">Đơn</th>
                      <th className="px-3 py-2 font-medium text-right">Tổng</th>
                      <th className="px-3 py-2 font-medium text-right">Điểm</th>
                      <th className="px-3 py-2 font-medium">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchases.map((p) => (
                      <tr key={p.id} className="border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2">
                          <p className="text-slate-800 font-medium tabular-nums">{p.id}</p>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {p.date} {p.time} · {p.items.reduce((s, i) => s + i.qty, 0)} món
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800 tabular-nums">{formatVND(p.total)}</td>
                        <td className="px-3 py-2 text-right text-amber-700 tabular-nums">+{p.pointsEarned}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex px-1.5 py-0.5 rounded-full border text-[11px] ${STATUS_STYLE[p.status]}`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 p-4 shrink-0">
          <button
            onClick={onEdit}
            className="w-full h-10 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
          >
            <Pencil className="h-4 w-4" />
            Chỉnh sửa thông tin khách hàng
          </button>
        </div>
      </div>
    </div>
  );
}
