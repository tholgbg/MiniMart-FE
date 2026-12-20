import { Minus, Plus, Trash2, StickyNote, Scale, Layers, ClockAlert } from 'lucide-react';
import {
  NEAR_EXPIRY_DAYS,
  getDaysUntilExpiry,
  type ProductBarcode,
  type ProductBatch,
} from '@/data/mockData';
import { formatExpiryShort, formatQty, formatVND } from '@/lib/format';
import { getEffectiveUnitPrice, getLineTotal, type CartLine } from './types';

export default function LineItems({
  lines,
  onQty,
  onSetQty,
  onRemove,
  onPatch,
  onChangeUnit,
  onChangeBatch,
}: {
  lines: CartLine[];
  onQty: (lineKey: string, delta: number) => void;
  onSetQty: (lineKey: string, qty: number) => void;
  onRemove: (lineKey: string) => void;
  onPatch: (lineKey: string, patch: Partial<Pick<CartLine, 'discount' | 'discount_percent_override' | 'note'>>) => void;
  onChangeUnit: (lineKey: string, barcodeObj: ProductBarcode) => void;
  onChangeBatch: (lineKey: string, batch: ProductBatch | null) => void;
}) {
  if (lines.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-slate-300 gap-2 py-8">
        <StickyNote className="h-9 w-9" />
        <p className="text-sm">Chưa có hàng trong giỏ</p>
        <p className="text-xs text-slate-300">Quét mã vạch, bấm phím PLU hoặc chọn sản phẩm bên trái</p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
      {lines.map((line) => {
        const isWeighable = Boolean(line.product.is_weighable);
        const step = isWeighable ? 0.5 : 1;
        const units = line.product.product_barcodes ?? [];
        const activeBatches = (line.product.batches ?? []).filter((b) => b.qty_on_hand > 0);
        const effectivePrice = getEffectiveUnitPrice(line);
        const lineTotal = getLineTotal(line);
        const hasBatchDiscount = line.discount_percent_override > 0;
        const batchDaysLeft = line.batch_expiry ? getDaysUntilExpiry(line.batch_expiry) : null;

        return (
          <div
            key={line.lineKey}
            className={`border rounded-lg p-2.5 space-y-1.5 ${
              hasBatchDiscount ? 'border-amber-300 bg-amber-50/25' : 'border-slate-200 bg-white'
            }`}
          >
            {/* Title + remove */}
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-slate-800 truncate">{line.product.name}</p>
                  {isWeighable && (
                    <span className="inline-flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-semibold text-sky-700">
                      <Scale className="h-2.5 w-2.5" />
                      Cân
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums mt-0.5 flex-wrap">
                  {hasBatchDiscount ? (
                    <>
                      <span className="line-through text-slate-300">{formatVND(line.unit_price)}</span>
                      <span className="font-semibold text-rose-600">{formatVND(effectivePrice)}</span>
                      <span className="px-1 py-0 rounded bg-rose-100 text-rose-700 font-semibold text-[10px]">
                        -{line.discount_percent_override}% xả lô
                      </span>
                    </>
                  ) : (
                    <span>{formatVND(effectivePrice)}</span>
                  )}
                  <span>/ {line.unit_name}</span>
                  {line.conversion_factor > 1 && (
                    <span className="text-slate-400">
                      (×{line.conversion_factor} {line.product.unit})
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => onRemove(line.lineKey)}
                className="text-slate-300 hover:text-rose-500 transition-colors shrink-0"
                aria-label="Xóa dòng"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Unit pack selector (product_barcodes) & Batch selector (batches) */}
            {(units.length > 1 || activeBatches.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {units.length > 1 && (
                  <label className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-md px-1.5 h-7 text-[11px] text-slate-600">
                    <Layers className="h-3 w-3 text-slate-400 shrink-0" />
                    <select
                      value={line.unit_name}
                      onChange={(e) => {
                        const found = units.find((u) => u.unit_name === e.target.value);
                        if (found) onChangeUnit(line.lineKey, found);
                      }}
                      className="bg-transparent text-[11px] font-medium text-slate-700 focus:outline-none"
                    >
                      {units.map((u) => (
                        <option key={u.barcode} value={u.unit_name}>
                          {u.unit_name} (×{u.conversion_factor})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {activeBatches.length > 0 && (
                  <label
                    className={`flex items-center gap-1 border rounded-md px-1.5 h-7 text-[11px] ${
                      batchDaysLeft !== null && batchDaysLeft <= NEAR_EXPIRY_DAYS
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <ClockAlert className="h-3 w-3 shrink-0" />
                    <select
                      value={line.batch_id ?? ''}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const found = activeBatches.find((b) => b.id === nextId) ?? null;
                        onChangeBatch(line.lineKey, found);
                      }}
                      className="bg-transparent text-[11px] font-medium focus:outline-none max-w-[195px]"
                    >
                      <option value="">Tự động (FEFO)</option>
                      {activeBatches.map((b) => {
                        const d = getDaysUntilExpiry(b.expiry_date);
                        const disc = b.discount_percent_override ? ` · -${b.discount_percent_override}%` : '';
                        return (
                          <option key={b.id} value={b.id}>
                            {b.batch_code} · HSD {formatExpiryShort(b.expiry_date)} ({d}n, còn {formatQty(b.qty_on_hand)}){disc}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Qty controls + discount + total */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onQty(line.lineKey, -step)}
                  className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors"
                  aria-label="Giảm"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={isWeighable ? 0.1 : 1}
                  step={isWeighable ? 0.1 : 1}
                  inputMode={isWeighable ? 'decimal' : 'numeric'}
                  value={line.qty}
                  onChange={(e) => {
                    const parsed = parseFloat(e.target.value);
                    if (!Number.isNaN(parsed) && parsed > 0) {
                      onSetQty(line.lineKey, Math.round(parsed * 1000) / 1000);
                    }
                  }}
                  aria-label="Số lượng"
                  className={`h-7 px-1 rounded-md border text-center text-sm font-semibold tabular-nums focus:outline-none focus:border-emerald-500 ${
                    isWeighable ? 'w-14 border-sky-200 bg-sky-50/40 text-sky-900' : 'w-12 border-slate-200 text-slate-800'
                  }`}
                />
                <button
                  onClick={() => onQty(line.lineKey, step)}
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
                onChange={(e) => onPatch(line.lineKey, { discount: Math.max(0, Number(e.target.value) || 0) })}
                placeholder="Giảm đ"
                title="Giảm giá trực tiếp (đ)"
                className="w-16 h-7 px-1.5 rounded-md border border-slate-200 text-xs tabular-nums text-slate-700 focus:outline-none focus:border-emerald-500"
              />

              {hasBatchDiscount && (
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={line.discount_percent_override}
                  onChange={(e) =>
                    onPatch(line.lineKey, {
                      discount_percent_override: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  title="Tỷ lệ % xả hàng theo lô"
                  className="w-12 h-7 px-1 rounded-md border border-amber-300 bg-amber-50 text-xs tabular-nums text-amber-800 text-center font-semibold focus:outline-none focus:border-amber-500"
                />
              )}

              <span className="ml-auto text-sm font-bold text-slate-900 tabular-nums">
                {formatVND(lineTotal)}
              </span>
            </div>

            {/* Note */}
            <input
              type="text"
              value={line.note}
              onChange={(e) => onPatch(line.lineKey, { note: e.target.value })}
              placeholder="Ghi chú (không đá, cắt mỏng, xả date...)"
              className="w-full h-7 px-2 rounded-md border border-slate-100 bg-slate-50 text-xs text-slate-600 placeholder:text-slate-300 focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
        );
      })}
    </div>
  );
}
