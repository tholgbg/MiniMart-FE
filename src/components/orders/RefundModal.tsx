import { useState } from 'react';
import { X, AlertTriangle, ShieldAlert, Loader2 } from 'lucide-react';
import type { Order, Role } from '@/data/mockData';
import { formatVND } from '@/lib/format';

export default function RefundModal({
  order,
  role,
  onClose,
  onConfirm,
}: {
  order: Order;
  role: Role;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = role === 'ADMIN';
  const requiredPhrase = isAdmin ? 'XAC NHAN' : 'DE XIN DUYET';
  const valid = reason.trim().length >= 5 && confirmText === requiredPhrase;

  const isPaid = order.status === 'Hoàn tất' || order.payments.some((p) => p.amount > 0);

  async function submit() {
    if (!valid || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-md border border-slate-200 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200 bg-rose-50">
          <AlertTriangle className="h-5 w-5 text-rose-600" />
          <h2 className="font-semibold text-rose-800">
            {isPaid ? 'Yêu cầu hoàn tiền' : 'Hủy đơn hàng'}
          </h2>
          <button
            onClick={onClose}
            className="ml-auto p-1.5 rounded-lg text-slate-400 hover:bg-white/70 transition-colors"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Đơn hàng</span>
              <span className="font-semibold text-slate-900 tabular-nums">{order.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Khách hàng</span>
              <span className="text-slate-800">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Số tiền</span>
              <span className="font-bold text-rose-600 tabular-nums">{formatVND(order.total)}</span>
            </div>
          </div>

          {!isAdmin && (
            <div className="flex gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Bạn đang dùng vai trò <strong>SALE (thu ngân)</strong>. Thao tác này chỉ hoàn tất khi
                <strong> ADMIN</strong> duyệt — đơn sẽ chuyển sang trạng thái chờ phê duyệt.
              </span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Lý do {isPaid ? 'hoàn tiền' : 'hủy đơn'} <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Ví dụ: Khách trả hàng do sai hạn sử dụng..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nhập <span className="font-mono bg-slate-100 rounded px-1 text-xs">{requiredPhrase}</span> để xác nhận
            </label>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
              placeholder={requiredPhrase}
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm font-mono tracking-wider text-slate-800 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="flex-1 h-10 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors text-sm"
            >
              Đóng
            </button>
            <button
              onClick={submit}
              disabled={!valid || submitting}
              className="flex-1 h-10 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none transition-colors text-sm flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isAdmin
                ? isPaid ? 'Duyệt hoàn tiền' : 'Xác nhận hủy đơn'
                : 'Gửi yêu cầu duyệt'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
