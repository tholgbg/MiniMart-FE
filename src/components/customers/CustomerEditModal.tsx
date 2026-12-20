import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { CUSTOMER_TIERS, type Customer, type Tier } from '@/data/mockData';

export default function CustomerEditModal({
  customer,
  onClose,
  onSave,
}: {
  customer: Customer | null;
  onClose: () => void;
  onSave: (c: Omit<Customer, 'id'> & { id?: string }) => Promise<void>;
}) {
  const isNew = customer === null;
  const [form, setForm] = useState<Omit<Customer, 'id'> & { id?: string }>(
    customer ?? {
      name: '',
      phone: '',
      points: 0,
      totalSpent: 0,
      orders: 0,
      lastPurchase: '—',
      debt: 0,
      credit_limit: 0,
      tier: 'Thân thiết',
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!form.name.trim()) return setError('Vui lòng nhập họ tên khách hàng');
    if (!/^[0-9\s]{8,12}$/.test(form.phone.trim())) return setError('Số điện thoại không hợp lệ (8-12 số)');
    setError(null);
    setSaving(true);
    try {
      await onSave({ ...form, name: form.name.trim(), phone: form.phone.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu khách hàng');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">{isNew ? 'Thêm khách hàng' : 'Chỉnh sửa khách hàng'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!isNew && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Mã khách hàng</label>
              <input
                value={form.id ?? ''}
                disabled
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm tabular-nums text-slate-500"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Họ tên *</label>
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="VD: Nguyễn Thị Bích"
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Số điện thoại *</label>
            <input
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="VD: 0903 123 456"
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Hạng thành viên</label>
            <select
              value={form.tier}
              onChange={(e) => set('tier', e.target.value as Tier)}
              className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
            >
              {CUSTOMER_TIERS.map((tier) => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Hạn mức ghi nợ (đ)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={form.credit_limit}
              onChange={(e) => set('credit_limit', Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
            />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>

        <div className="p-4 border-t border-slate-200 flex gap-2">
          <button onClick={onClose} className="flex-1 h-10 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50">
            Hủy
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
}
