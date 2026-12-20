import { useState, useRef, useEffect, useMemo } from 'react';
import {
  ScanBarcode, Search, AlertCircle, CheckCircle2, Loader2, Zap, Scale, Layers, ClockAlert,
} from 'lucide-react';
import {
  CATEGORIES,
  NEAR_EXPIRY_DAYS,
  getNearestExpiringBatch,
  type Category,
  type Product,
  type ProductBatch,
} from '@/data/mockData';
import type { BarcodeLookupResult } from '@/services/mockApi';
import { formatExpiryShort, formatQty, formatVND } from '@/lib/format';
import { EmptyState, ProductGridSkeleton } from '@/components/AsyncState';

export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (p: Product, options?: { batch?: ProductBatch | null }) => void;
}) {
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.minStock;
  const nearestBatch = getNearestExpiringBatch(product);
  const isNearExpiry =
    nearestBatch !== null && nearestBatch.daysLeft <= NEAR_EXPIRY_DAYS;
  const hasMultiUnit = (product.product_barcodes?.length ?? 0) > 1;

  return (
    <div
      className={`group bg-white border rounded-xl p-2.5 flex flex-col gap-2 transition-all ${
        outOfStock
          ? 'border-slate-200 opacity-55'
          : isNearExpiry
            ? 'border-amber-300 hover:border-amber-500 hover:ring-2 hover:ring-amber-100'
            : 'border-slate-200 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-100'
      }`}
    >
      <button
        onClick={() => onAdd(product)}
        disabled={outOfStock}
        className="text-left flex flex-col gap-2 flex-1 disabled:pointer-events-none"
      >
        <div className="relative h-20 rounded-lg overflow-hidden bg-slate-100 w-full">
          {product.image && (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          )}
          <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
            {product.is_weighable && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-600/90 text-white text-[10px] font-semibold">
                <Scale className="h-2.5 w-2.5" />
                Cân
              </span>
            )}
            {hasMultiUnit && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800/80 text-white text-[10px] font-medium">
                <Layers className="h-2.5 w-2.5" />
                {product.product_barcodes!.length} QC
              </span>
            )}
          </div>
          {lowStock && (
            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-semibold text-amber-800 tabular-nums">
              Còn {formatQty(product.stock)}
            </span>
          )}
          {outOfStock && (
            <span className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
              <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-medium">Hết hàng</span>
            </span>
          )}
        </div>
        <div className="min-w-0 w-full">
          <p className="text-sm font-medium text-slate-800 truncate">{product.name}</p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {product.sku} · tồn {formatQty(product.stock)}
          </p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-sm font-bold text-emerald-700 tabular-nums">{formatVND(product.sellPrice)}</span>
            <span className="text-[11px] text-slate-400">/ {product.unit}</span>
          </div>
        </div>
      </button>

      {/* Near-expiry batch clearance quick button */}
      {!outOfStock && isNearExpiry && nearestBatch && (
        <button
          onClick={() => onAdd(product, { batch: nearestBatch })}
          className={`w-full rounded-lg border px-2 py-1 text-[10px] font-semibold flex items-center justify-between gap-1 transition-colors ${
            nearestBatch.daysLeft <= 2
              ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
              : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
          }`}
          title={`Bán nhanh lô ${nearestBatch.batch_code} (HSD ${formatExpiryShort(nearestBatch.expiry_date)})`}
        >
          <span className="flex items-center gap-1 truncate">
            <ClockAlert className="h-3 w-3 shrink-0" />
            HSD {formatExpiryShort(nearestBatch.expiry_date)} ({formatQty(nearestBatch.qty_on_hand)})
          </span>
          {nearestBatch.discount_percent_override ? (
            <span className="shrink-0 bg-white/80 rounded px-1 tabular-nums">
              -{nearestBatch.discount_percent_override}%
            </span>
          ) : (
            <span className="shrink-0">Xả lô</span>
          )}
        </button>
      )}
    </div>
  );
}

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  onAdd: (p: Product, options?: { matchedBarcode?: BarcodeLookupResult['matchedBarcode']; batch?: ProductBatch | null }) => void;
  onBarcodeSubmit: (code: string) => Promise<BarcodeLookupResult | null>;
  barcodeError: string | null;
  onBarcodeError: (msg: string | null) => void;
}

export default function ProductGrid({
  products,
  loading = false,
  onAdd,
  onBarcodeSubmit,
  barcodeError,
  onBarcodeError,
}: ProductGridProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('Tất cả');
  const [scanning, setScanning] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const quickInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    quickInputRef.current?.focus();
  }, []);

  const quickKeys = useMemo(
    () =>
      products
        .filter((p) => p.is_pos_quick_key)
        .sort((a, b) => (a.quick_key_order ?? 999) - (b.quick_key_order ?? 999)),
    [products],
  );

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = quickInputRef.current?.value ?? '';
    if (!value.trim() || scanning) return;
    setScanning(true);
    onBarcodeError(null);
    try {
      const result = await onBarcodeSubmit(value.trim());
      if (result) {
        const { product: found, matchedBarcode } = result;
        const neededBase = matchedBarcode?.conversion_factor ?? 1;
        if (found.stock < neededBase) {
          setFlash(null);
          onBarcodeError(
            `"${found.name}" không đủ tồn cho quy cách ${matchedBarcode?.unit_name ?? found.unit} (còn ${formatQty(found.stock)} ${found.unit})`,
          );
        } else {
          onAdd(found, { matchedBarcode });
          if (quickInputRef.current) quickInputRef.current.value = '';
          const unitLabel = matchedBarcode ? ` [${matchedBarcode.unit_name} ×${matchedBarcode.conversion_factor}]` : '';
          setFlash({ ok: true, text: `Đã thêm ${found.name}${unitLabel}` });
        }
      } else {
        setFlash(null);
        onBarcodeError(`Không tìm thấy sản phẩm với mã "${value.trim()}"`);
      }
    } catch (err) {
      setFlash(null);
      onBarcodeError(err instanceof Error ? err.message : 'Lỗi quét mã vạch');
    } finally {
      setScanning(false);
      window.setTimeout(() => setFlash(null), 2500);
    }
  }

  const filtered = products.filter((p) => {
    const matchCategory = category === 'Tất cả' || p.category === category;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q) ||
      (p.product_barcodes ?? []).some((pb) => pb.barcode.toLowerCase().includes(q));
    return matchCategory && matchQuery;
  });

  return (
    <div className="h-full flex flex-col min-h-0 gap-3">
      {/* Quick barcode input + search */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
        <form onSubmit={handleQuickSubmit} className="relative">
          {scanning ? (
            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-emerald-600" />
          ) : (
            <ScanBarcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
          )}
          <input
            ref={quickInputRef}
            type="text"
            placeholder="Quét mã vạch / thùng / PLU01 rồi Enter"
            className="w-full h-10 pl-9 pr-14 rounded-lg border border-emerald-300 bg-emerald-50/40 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition-colors"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-400 border border-slate-200 bg-white rounded px-1.5 py-0.5">
            Enter
          </kbd>
        </form>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên hàng, SKU, mã thùng..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-colors"
          />
        </div>
      </div>

      {/* Quick Keys (PLU) — pinned non-barcode items */}
      {!loading && quickKeys.length > 0 && (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-2.5 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              <Zap className="h-3.5 w-3.5 text-emerald-600" />
              Ghim bán nhanh (không mã vạch / PLU)
            </span>
            <span className="text-[11px] text-emerald-700/70 tabular-nums">
              {quickKeys.length} phím · chạm để thêm ngay
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-1.5">
            {quickKeys.map((p) => {
              const out = p.stock <= 0;
              const nearest = getNearestExpiringBatch(p);
              const near = nearest && nearest.daysLeft <= NEAR_EXPIRY_DAYS;
              return (
                <button
                  key={p.id}
                  onClick={() => onAdd(p)}
                  disabled={out}
                  className={`text-left rounded-lg border px-2.5 py-2 transition-all bg-white disabled:opacity-45 disabled:pointer-events-none ${
                    near
                      ? 'border-amber-300 hover:border-amber-500 hover:bg-amber-50/50'
                      : 'border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-emerald-700 tabular-nums">
                      {p.sku}
                    </span>
                    {p.is_weighable && (
                      <Scale className="h-3 w-3 text-sky-600 shrink-0" aria-label="Hàng cân" />
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{p.name}</p>
                  <p className="text-[11px] font-medium text-emerald-700 tabular-nums">
                    {formatVND(p.sellPrice)}/{p.unit}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 shrink-0">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium transition-colors ${
              category === c
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Flash / error messages */}
      {flash?.ok && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800 shrink-0">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {flash.text}
        </div>
      )}
      {barcodeError && (
        <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 shrink-0">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {barcodeError}
        </div>
      )}

      {/* Grid */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-0.5">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Không có sản phẩm phù hợp"
            description="Thử xóa bộ lọc hoặc tìm theo SKU / mã vạch / mã thùng khác."
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-2.5">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} onAdd={onAdd} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
