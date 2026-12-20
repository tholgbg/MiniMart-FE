import { Minus, Plus, Trash2, StickyNote } from 'lucide-react';
import { formatVND } from '@/lib/format';
import type { CartLine } from './types';

export default function LineItems({
  lines,
  onQty,
  onRemove,
  onPatch,
}: {
  lines: CartLine[];
  onQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onPatch: (productId: string, patch: Partial<Pick<CartLine, 'discount' | 'note'>>) => void;
}) {
  if (lines.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-slate-300 gap-2 py-8">
        <StickyNote className="h-9 w-9" />
        <p className="text-sm">Chưa có hàng trong giỏ</p>
        <p className="text-xs text-slate-300">Quét mã vạch hoặc chọn sản phẩm bên trái</p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
      {lines.map((line) => {
        const lineTotal = Math.max(0, line.product.sellPrice * line.qty - line.discount);
        return (
          <div key={line.product.id} className="border border-slate-200 rounded-lg p-2.5">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{line.product.name}</p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {formatVND(line.product.sellPrice)} / {line.product.unit}
                </p>
              </div>
              <button
                onClick={() => onRemove(line.product.id)}
                className="text-slate-300 hover:text-rose-500 transition-colors shrink-0"
                aria-label="Xóa dòng"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onQty(line.product.id, -1)}
                  className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors"
                  aria-label="Giảm"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums">{line.qty}</span>
                <button
                  onClick={() => onQty(line.product.id, 1)}
                  className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors"
                  aria-label="Tăng"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <input
                type="number"
                min={0}
                value={line.discount || ''}
                onChange={(e) => onPatch(line.product.id, { discount: Math.max(0, Number(e.target.value) || 0) })}
                placeholder="Giảm giá"
                title="Giảm giá (đ)"
                className="w-20 h-7 px-2 rounded-md border border-slate-200 text-xs tabular-nums text-slate-700 focus:outline-none focus:border-emerald-500"
              />

              <span className="ml-auto text-sm font-bold text-slate-900 tabular-nums">
                {formatVND(lineTotal)}
              </span>
            </div>

            <input
              type="text"
              value={line.note}
              onChange={(e) => onPatch(line.product.id, { note: e.target.value })}
              placeholder="Ghi chú (không đá, đổi hương...)"
              className="mt-1.5 w-full h-7 px-2 rounded-md border border-slate-100 bg-slate-50 text-xs text-slate-600 placeholder:text-slate-300 focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
        );
      })}
    </div>
  );
}
