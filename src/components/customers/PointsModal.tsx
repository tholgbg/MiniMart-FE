import { useState } from 'react';
import { X, Star, MinusCircle, Loader2 } from 'lucide-react';
import type { Customer } from '@/data/mockData';
import { formatVND } from '@/lib/format';

export default function PointsModal({
  customer,
  mode,
  pointRate = 10000,
  onClose,
  onSave,
}: {
  customer: Customer;
  mode: 'add' | 'subtract';
  pointRate?: number;
  onClose: () => void;
  onSave: (points: number, reason: string) => Promise<void>;
}) {
  const [points, setPoints] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = Number(points) || 0;
  const invalid = mode === 'subtract' ? value <= 0 || value > customer.points : value <= 0;

  async function submit() {
    if (invalid) {
      setError(
        mode === 'subtract' && value > customer.points
          ? `Không thể trừ quá ${customer.points.toLocaleString('vi-VN')} điểm đang có`
          : 'Vui lòng nhập số điểm hợp lệ',
      );
      return;
    }
    if (reason.trim().length < 5) {
      setError('Vui lòng ghi rõ lý do điều chỉnh (tối thiểu 5 ký tự)');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(value, reason.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể điều chỉnh điểm');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 overflow-hidden">
        <div className={`flex items-center gap-2 px-4 py-3 border-b ${
          mode === 'add' ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'
        }`}>
          {mode === 'add'
            ? <Star className="h-5 w-5 text-amber-500" />
            : <MinusCircle className="h-5 w-5 text-rose-600" />}
          <h2 className="font-semibold text-slate-900">
            {mode === 'add' ? 'Cộng điểm tích lũy' : 'Trừ điểm tích lũy'}
          </h2>
          <button onClick={onClose} className="ml-auto p-1.5 rounded-lg text-slate-400 hover:bg-white/70" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
            <span className="text-slate-500">{customer.name}</span>
            <span className="font-semibold text-amber-700 tabular-nums">
              {customer.points.toLocaleString('vi-VN')} điểm
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Số điểm {mode === 'subtract' ? 'trừ' : 'cộng'} *
            </label>
            <input
              type="number" min={1}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              placeholder="VD: 50"
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
              Ước tính giá trị quy đổi: {formatVND(value * pointRate)}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Lý do điều chỉnh *</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder={mode === 'add' ? 'VD: Tặng điểm bù sự cố khi thanh toán...' : 'VD: Trừ điểm do trả hàng...'}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50">
              Hủy
            </button>
            <button
              onClick={submit}
              disabled={saving}
              className={`flex-1 h-10 rounded-lg text-white text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 ${
                mode === 'add' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Xác nhận
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
