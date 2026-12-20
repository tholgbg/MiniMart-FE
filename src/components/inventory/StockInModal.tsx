import { useState } from 'react';
import { X, Plus, Trash2, Loader2 } from 'lucide-react';
import type { Product } from '@/data/mockData';
import { formatVND } from '@/lib/format';

interface Row {
  productId: string;
  qty: number;
  unitCost?: number;
}

export default function StockInModal({
  type,
  products,
  onClose,
  onSave,
}: {
  type: 'Nhập hàng' | 'Xuất hủy';
  products: Product[];
  onClose: () => void;
  onSave: (
    supplier: string,
    rows: { productId: string; qty: number; unitCost?: number }[],
    note?: string,
  ) => Promise<void>;
}) {
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [rows, setRows] = useState<Row[]>([{ productId: '', qty: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setRow(idx: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  const total = rows.reduce((s, r) => {
    const p = products.find((mp) => mp.id === r.productId);
    const cost = r.unitCost ?? p?.costPrice ?? 0;
    return s + (p ? cost * r.qty : 0);
  }, 0);

  async function submit() {
    const filled = rows.filter((r) => r.productId && r.qty > 0);
    if (type === 'Nhập hàng' && !supplier.trim()) return setError('Vui lòng nhập nhà cung cấp');
    if (filled.length === 0) return setError('Thêm ít nhất một dòng sản phẩm hợp lệ');
    setError(null);
    setSaving(true);
    try {
      await onSave(
        supplier.trim() || '—',
        filled.map((r) => ({
          productId: r.productId,
          qty: r.qty,
          unitCost: r.unitCost,
        })),
        note.trim() || undefined,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu phiếu kho');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">
            {type === 'Nhập hàng' ? 'Tạo phiếu nhập hàng' : 'Tạo phiếu xuất hủy'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Nhà cung cấp {type === 'Nhập hàng' ? '*' : '(không bắt buộc)'}
            </label>
            <input
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="VD: Công ty TNHH Vinamilk"
              disabled={type === 'Xuất hủy'}
              className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Ghi chú</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'Nhập hàng' ? 'VD: Nhập lô mới tháng 12' : 'VD: Hết hạn sử dụng / rách bao bì'}
              className="w-full h-9 rounded-lg border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-500">Danh sách sản phẩm</label>
            {rows.map((row, idx) => {
              const product = products.find((mp) => mp.id === row.productId);
              const cost = row.unitCost ?? product?.costPrice ?? 0;
              return (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={row.productId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const matched = products.find((mp) => mp.id === nextId);
                      setRow(idx, { productId: nextId, unitCost: matched?.costPrice });
                    }}
                    className="flex-1 min-w-0 h-9 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">— Chọn sản phẩm —</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.sku} · tồn {p.stock})</option>
                    ))}
                  </select>
                  <input
                    type="number" min={1}
                    value={row.qty || ''}
                    onChange={(e) => setRow(idx, { qty: Math.max(1, Number(e.target.value) || 0) })}
                    placeholder="SL"
                    className="w-16 h-9 rounded-lg border border-slate-200 px-2 text-sm tabular-nums text-right focus:outline-none focus:border-emerald-500"
                  />
                  {type === 'Nhập hàng' && (
                    <input
                      type="number" min={0}
                      value={row.unitCost ?? ''}
                      onChange={(e) => setRow(idx, { unitCost: Math.max(0, Number(e.target.value) || 0) })}
                      placeholder="Giá vốn"
                      title="Cập nhật giá vốn (đ)"
                      className="w-24 h-9 rounded-lg border border-slate-200 px-2 text-xs tabular-nums text-right focus:outline-none focus:border-emerald-500"
                    />
                  )}
                  <span className="w-24 text-right text-sm tabular-nums text-slate-700 shrink-0">
                    {product ? formatVND(cost * row.qty) : '—'}
                  </span>
                  <button
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={rows.length === 1}
                    className="p-1.5 rounded-md text-slate-300 hover:text-rose-500 disabled:opacity-30 disabled:pointer-events-none shrink-0"
                    aria-label="Xóa dòng"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
            <button
              onClick={() => setRows((prev) => [...prev, { productId: '', qty: 1 }])}
              className="h-8 px-3 rounded-lg border border-dashed border-slate-300 text-xs font-medium text-slate-500 hover:border-emerald-500 hover:text-emerald-700 flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm dòng
            </button>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5">
            <span className="text-sm font-medium text-slate-600">Tổng tiền phiếu</span>
            <span className="text-lg font-bold text-emerald-700 tabular-nums">{formatVND(total)}</span>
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
            Lưu phiếu
          </button>
        </div>
      </div>
    </div>
  );
}
