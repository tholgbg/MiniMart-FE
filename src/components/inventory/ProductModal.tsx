import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import {
  CATEGORY_NAMES,
  PRODUCT_LOCATIONS,
  type CategoryName,
  type Product,
} from '@/data/mockData';

export default function ProductModal({
  product,
  onClose,
  onSave,
}: {
  product: Product | null;
  onClose: () => void;
  onSave: (p: Omit<Product, 'id'> & { id?: string }) => Promise<void>;
}) {
  const isNew = product === null;
  const [form, setForm] = useState<Omit<Product, 'id'> & { id?: string }>(
    product ?? {
      sku: `MM-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      barcode: `893${String(Math.floor(Math.random() * 10 ** 9)).padStart(9, '0')}`,
      name: '',
      unit: 'gói',
      sellPrice: 0,
      costPrice: 0,
      stock: 0,
      minStock: 10,
      location: 'Kệ',
      category: 'Đồ uống',
      image: '',
    },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    if (!form.name.trim()) return setError('Vui lòng nhập tên sản phẩm');
    if (form.sellPrice <= 0) return setError('Giá bán phải lớn hơn 0');
    if (form.costPrice < 0) return setError('Giá vốn không hợp lệ');
    setError(null);
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm');
    } finally {
      setSaving(false);
    }
  }

  const margin =
    form.sellPrice > 0 ? Math.round(((form.sellPrice - form.costPrice) / form.sellPrice) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-lg border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">{isNew ? 'Thêm sản phẩm mới' : 'Sửa sản phẩm'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Tên sản phẩm *</label>
            <input
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="VD: Sữa tươi Vinamilk 180ml"
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">SKU</label>
              <input
                value={form.sku}
                onChange={(e) => set('sku', e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Mã vạch</label>
              <input
                value={form.barcode}
                onChange={(e) => set('barcode', e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Nhóm hàng</label>
              <select
                value={form.category}
                onChange={(e) => set('category', e.target.value as CategoryName)}
                className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
              >
                {CATEGORY_NAMES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">ĐVT</label>
              <input
                value={form.unit}
                onChange={(e) => set('unit', e.target.value)}
                placeholder="gói / chai / hộp"
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Vị trí</label>
              <select
                value={form.location}
                onChange={(e) => set('location', e.target.value as Product['location'])}
                className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
              >
                {PRODUCT_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Giá vốn (đ)</label>
              <input
                type="number" min={0}
                value={form.costPrice || ''}
                onChange={(e) => set('costPrice', Number(e.target.value) || 0)}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Giá bán (đ) *</label>
              <input
                type="number" min={0}
                value={form.sellPrice || ''}
                onChange={(e) => set('sellPrice', Number(e.target.value) || 0)}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Tồn hiện tại</label>
              <input
                type="number" min={0}
                value={form.stock}
                onChange={(e) => set('stock', Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Mức tối thiểu</label>
              <input
                type="number" min={0}
                value={form.minStock}
                onChange={(e) => set('minStock', Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex items-end">
              <p className="text-xs text-slate-400">
                Biên lợi nhuận:{' '}
                <span className={`font-semibold tabular-nums ${margin >= 15 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {margin}%
                </span>
              </p>
            </div>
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
            {isNew ? 'Thêm sản phẩm' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
}
