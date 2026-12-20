import { useState, useRef, useEffect } from 'react';
import { ScanBarcode, Search, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { CATEGORIES, type Category, type Product } from '@/data/mockData';
import { formatVND } from '@/lib/format';
import { EmptyState, ProductGridSkeleton } from '@/components/AsyncState';

export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (p: Product) => void;
}) {
  const outOfStock = product.stock === 0;
  const lowStock = !outOfStock && product.stock <= product.minStock;
  return (
    <button
      onClick={() => onAdd(product)}
      disabled={outOfStock}
      className="group text-left bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col gap-2 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-100 disabled:opacity-50 disabled:pointer-events-none transition-all"
    >
      <div className="relative h-20 rounded-lg overflow-hidden bg-slate-100">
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
        {lowStock && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-semibold text-amber-800 tabular-nums">
            Còn {product.stock}
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-medium">Hết hàng</span>
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">{product.name}</p>
        <p className="text-[11px] text-slate-400 tabular-nums">
          {product.sku} · tồn {product.stock}
        </p>
        <div className="flex items-center justify-between mt-1">
          <span className="text-sm font-bold text-emerald-700 tabular-nums">{formatVND(product.sellPrice)}</span>
          <span className="text-[11px] text-slate-400">/ {product.unit}</span>
        </div>
      </div>
    </button>
  );
}

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  onAdd: (p: Product) => void;
  onBarcodeSubmit: (code: string) => Promise<Product | null>;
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

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = quickInputRef.current?.value ?? '';
    if (!value.trim() || scanning) return;
    setScanning(true);
    onBarcodeError(null);
    try {
      const found = await onBarcodeSubmit(value.trim());
      if (found) {
        if (found.stock === 0) {
          setFlash(null);
          onBarcodeError(`"${found.name}" hiện đã hết hàng trong kho`);
        } else {
          onAdd(found);
          if (quickInputRef.current) quickInputRef.current.value = '';
          setFlash({ ok: true, text: `Đã thêm ${found.name}` });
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
      p.barcode.toLowerCase().includes(q);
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
            placeholder="Quét mã vạch / nhập SKU rồi nhấn Enter"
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
            placeholder="Tìm theo tên hàng..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-colors"
          />
        </div>
      </div>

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
            description="Thử xóa bộ lọc hoặc tìm theo SKU / mã vạch khác."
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
