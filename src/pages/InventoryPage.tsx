import { useState, useEffect, useCallback } from 'react';
import {
  PackageSearch, Layers, ClipboardList, Plus, Pencil, AlertTriangle, PackageX,
  CircleDollarSign, BarChart3, Search, Minus,
} from 'lucide-react';
import {
  CATEGORIES,
  MOVEMENT_TYPES,
  type MovementType,
  type Product,
  type StockMovement,
  type StocktakeLine,
  type StocktakeSession,
} from '@/data/mockData';
import {
  adjustStock,
  applyStocktakeVariance,
  createStockMovement,
  getProducts,
  getStockMovements,
  getStocktakes,
  upsertProduct,
} from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import ProductModal from '@/components/inventory/ProductModal';
import StockInModal from '@/components/inventory/StockInModal';
import StocktakeDetail from '@/components/inventory/StocktakeDetail';
import { EmptyState, ErrorBanner, InlineSpinner, TableSkeletonRows } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

type Tab = 'tonkho' | 'phieu' | 'kiemke';
const TABS: { id: Tab; label: string; icon: typeof PackageSearch }[] = [
  { id: 'tonkho', label: 'Tồn kho', icon: PackageSearch },
  { id: 'phieu', label: 'Phiếu nhập / Xuất', icon: Layers },
  { id: 'kiemke', label: 'Kiểm kê', icon: ClipboardList },
];

const STOCK_FILTERS = ['Tất cả', 'Sắp hết hàng', 'Hết hàng', 'Còn nhiều'] as const;

export default function InventoryPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('tonkho');
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [sessions, setSessions] = useState<StocktakeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);

  // Tồn kho filters
  const [catFilter, setCatFilter] = useState('Tất cả');
  const [stockFilter, setStockFilter] = useState<(typeof STOCK_FILTERS)[number]>('Tất cả');
  const [locFilter, setLocFilter] = useState<'Tất cả' | Product['location']>('Tất cả');
  const [query, setQuery] = useState('');

  // Movements filter
  const [moveFilter, setMoveFilter] = useState<'Tất cả' | MovementType>('Tất cả');

  // Modals
  const [editing, setEditing] = useState<Product | null | 'new'>(null);
  const [movementType, setMovementType] = useState<'Nhập hàng' | 'Xuất hủy' | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, movs, takes] = await Promise.all([
        getProducts(),
        getStockMovements(moveFilter === 'Tất cả' ? undefined : moveFilter),
        getStocktakes(),
      ]);
      setProducts(prods);
      setMovements(movs);
      setSessions(takes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu kho');
    } finally {
      setLoading(false);
    }
  }, [moveFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // KPIs
  const totalValue = products.reduce((s, p) => s + p.costPrice * p.stock, 0);
  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outCount = products.filter((p) => p.stock === 0).length;

  const filtered = products.filter((p) => {
    if (catFilter !== 'Tất cả' && p.category !== catFilter) return false;
    if (locFilter !== 'Tất cả' && p.location !== locFilter) return false;
    if (stockFilter === 'Sắp hết hàng' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
    if (stockFilter === 'Hết hàng' && p.stock !== 0) return false;
    if (stockFilter === 'Còn nhiều' && p.stock <= p.minStock) return false;
    const q = query.trim().toLowerCase();
    if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q) && !p.barcode.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  async function saveProduct(payload: Omit<Product, 'id'> & { id?: string }) {
    const saved = await upsertProduct(payload);
    setEditing(null);
    showToast(`Đã lưu sản phẩm "${saved.name}"`);
    await loadAll();
  }

  async function quickAdjust(p: Product, delta: number) {
    if (adjustingId) return;
    setAdjustingId(p.id);
    try {
      const updated = await adjustStock(
        p.id,
        delta,
        delta > 0 ? 'Bổ sung nhanh tồn kho' : 'Giảm nhanh tồn kho',
      );
      setProducts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      const movs = await getStockMovements(moveFilter === 'Tất cả' ? undefined : moveFilter);
      setMovements(movs);
      showToast(`Đã cập nhật tồn ${updated.sku}: còn ${updated.stock} ${updated.unit}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể điều chỉnh tồn kho', 'error');
    } finally {
      setAdjustingId(null);
    }
  }

  async function saveMovement(
    supplier: string,
    rows: { productId: string; qty: number; unitCost?: number }[],
    note?: string,
  ) {
    if (!movementType) return;
    const created = await createStockMovement({
      type: movementType,
      supplier,
      note,
      lines: rows,
    });
    setMovementType(null);
    showToast(`Đã lưu phiếu ${created.id} — tồn kho đã được cập nhật`);
    await loadAll();
  }

  async function handleBalance(sessionId: string, updatedLines: StocktakeLine[]) {
    try {
      const res = await applyStocktakeVariance(sessionId, updatedLines);
      showToast(
        res.adjustedCount > 0
          ? `Đã chốt ${sessionId} — điều chỉnh ${res.adjustedCount} SKU (${res.movement?.id ?? ''})`
          : `Đã chốt ${sessionId} — không có chênh lệch`,
      );
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cân bằng kho', 'error');
    }
  }

  const openSession = sessions.find((s) => s.status === 'Đang đếm') ?? null;
  const productCost = (sku: string) => products.find((p) => p.sku === sku)?.costPrice ?? 0;

  const kpis = [
    { label: 'Tổng SKU', value: products.length.toLocaleString('vi-VN'), icon: BarChart3, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
    { label: 'Giá trị tồn kho', value: formatVND(totalValue), icon: CircleDollarSign, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'Sắp hết hàng', value: String(lowCount), icon: AlertTriangle, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Hết hàng', value: String(outCount), icon: PackageX, tone: 'text-rose-700 bg-rose-50 border-rose-200' },
  ];

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`h-9 px-4 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${
              tab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAll} />}

      {/* ============ TAB 1: Tồn kho ============ */}
      {tab === 'tonkho' && (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {kpis.map(({ label, value, icon: Icon, tone }) => (
              <div key={label} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                <div className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-40">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm SKU / mã vạch / tên..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'Tất cả' ? 'Danh mục: Tất cả' : c}</option>)}
            </select>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
              className="h-9 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
            >
              {STOCK_FILTERS.map((f) => (
                <option key={f} value={f}>{f === 'Tất cả' ? 'Trạng thái: Tất cả' : f}</option>
              ))}
            </select>
            <select
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value as typeof locFilter)}
              className="h-9 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Tất cả">Vị trí: Tất cả</option>
              <option value="Kho">Kho</option>
              <option value="Kệ">Kệ</option>
            </select>
            <button
              onClick={() => setEditing('new')}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1.5 ml-auto"
            >
              <Plus className="h-4 w-4" />
              Thêm sản phẩm
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
                    <th className="px-4 py-2.5 font-medium">SKU / Mã vạch</th>
                    <th className="px-4 py-2.5 font-medium">Tên SP</th>
                    <th className="px-4 py-2.5 font-medium">ĐVT</th>
                    <th className="px-4 py-2.5 font-medium text-right">Tồn hiện tại</th>
                    <th className="px-4 py-2.5 font-medium text-right">Mức tối thiểu</th>
                    <th className="px-4 py-2.5 font-medium text-right">Giá vốn</th>
                    <th className="px-4 py-2.5 font-medium text-right">Giá bán</th>
                    <th className="px-4 py-2.5 font-medium">Trạng thái</th>
                    <th className="px-4 py-2.5 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <TableSkeletonRows rows={6} cols={9} />
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9}>
                        <EmptyState title="Không có sản phẩm nào khớp bộ lọc" />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => {
                      const out = p.stock === 0;
                      const low = !out && p.stock <= p.minStock;
                      const busy = adjustingId === p.id;
                      return (
                        <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3">
                            <p className="text-slate-800 font-medium tabular-nums">{p.sku}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums">{p.barcode}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-800 font-medium">{p.name}</td>
                          <td className="px-4 py-3 text-slate-500">{p.unit}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={`font-semibold tabular-nums ${out ? 'text-rose-600' : low ? 'text-amber-700' : 'text-slate-800'}`}>
                              {p.stock}
                            </span>
                            <span className="text-[11px] text-slate-400 ml-1">· {p.location}</span>
                          </td>
                          <td className="px-4 py-3 text-right text-slate-500 tabular-nums">{p.minStock}</td>
                          <td className="px-4 py-3 text-right text-slate-500 tabular-nums">{formatVND(p.costPrice)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">{formatVND(p.sellPrice)}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs ${
                              out
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : low
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}>
                              {out ? 'Hết hàng' : low ? 'Sắp hết' : 'Ổn định'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => quickAdjust(p, -1)}
                                disabled={busy || p.stock === 0}
                                title="Giảm nhanh 1"
                                className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => quickAdjust(p, 1)}
                                disabled={busy}
                                title="Tăng nhanh 1"
                                className="p-1 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 disabled:opacity-30 transition-colors"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setEditing(p)}
                                title="Sửa nhanh"
                                className="p-1.5 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============ TAB 2: Phiếu nhập / xuất ============ */}
      {tab === 'phieu' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2">
            <Layers className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Phiếu nhập / Xuất kho</h2>
            <div className="flex gap-1 ml-2">
              {(['Tất cả', ...MOVEMENT_TYPES] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setMoveFilter(t)}
                  className={`h-7 px-2.5 rounded-full border text-xs font-medium transition-colors ${
                    moveFilter === t
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setMovementType('Xuất hủy')}
                className="h-9 px-3 rounded-lg border border-rose-200 text-rose-600 text-sm font-medium hover:bg-rose-50 flex items-center gap-1.5"
              >
                <PackageX className="h-4 w-4" />
                Xuất hủy
              </button>
              <button
                onClick={() => setMovementType('Nhập hàng')}
                className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Tạo phiếu nhập
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-2.5 font-medium">Mã phiếu</th>
                  <th className="px-4 py-2.5 font-medium">Ngày</th>
                  <th className="px-4 py-2.5 font-medium">Loại</th>
                  <th className="px-4 py-2.5 font-medium">Nhà cung cấp / Ghi chú</th>
                  <th className="px-4 py-2.5 font-medium text-right">Số mặt hàng</th>
                  <th className="px-4 py-2.5 font-medium text-right">Tổng tiền</th>
                  <th className="px-4 py-2.5 font-medium">Trạng thái</th>
                  <th className="px-4 py-2.5 font-medium">Người tạo</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeletonRows rows={5} cols={8} />
                ) : movements.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState title="Chưa có phiếu kho nào" />
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-800 tabular-nums">{m.id}</td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">{m.date}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${
                          m.type === 'Nhập hàng'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : m.type === 'Xuất hủy'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {m.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <span>{m.supplier}</span>
                        {m.note && <span className="block text-[11px] text-slate-400">{m.note}</span>}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{m.itemCount}</td>
                      <td className={`px-4 py-3 text-right font-semibold tabular-nums ${m.total < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {formatVND(m.total)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${
                          m.status === 'Hoàn tất'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{m.createdBy}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============ TAB 3: Kiểm kê ============ */}
      {tab === 'kiemke' && (
        <div className="space-y-4">
          {loading ? (
            <InlineSpinner label="Đang tải phiên kiểm kê..." />
          ) : sessions.length === 0 ? (
            <EmptyState title="Chưa có phiên kiểm kê nào" />
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <ClipboardList className="h-5 w-5 text-slate-400" />
                  <div>
                    <p className="font-semibold text-slate-900 text-sm tabular-nums">{s.id}</p>
                    <p className="text-xs text-slate-400">{s.scope} · {s.date} · {s.createdBy}</p>
                  </div>
                  <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border ${
                    s.status === 'Đã chốt'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {s.status}
                  </span>
                </div>
                <StocktakeDetail session={s} productCost={productCost} onBalance={handleBalance} />
              </div>
            ))
          )}
          {!loading && sessions.length > 0 && openSession === null && (
            <p className="text-sm text-slate-400 text-center py-4">Tất cả phiên kiểm kê đã được chốt</p>
          )}
        </div>
      )}

      {/* Modals */}
      {editing !== null && (
        <ProductModal product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={saveProduct} />
      )}
      {movementType && (
        <StockInModal type={movementType} products={products} onClose={() => setMovementType(null)} onSave={saveMovement} />
      )}
    </div>
  );
}
