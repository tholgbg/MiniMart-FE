import { useState, useEffect, useCallback } from 'react';
import {
  CircleDollarSign, ShoppingBag, ReceiptText, Gauge, ArrowRight, TriangleAlert,
  CalendarDays, ChevronDown, Printer, Loader2,
} from 'lucide-react';
import {
  TIMEFRAME_LABELS, BRANCHES,
  type Timeframe, type DashboardData, type PageId,
} from '@/data/mockData';
import { getDashboardData, getProducts, createStockMovement } from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import RevenueChart from '@/components/dashboard/RevenueChart';
import PaymentDonut from '@/components/dashboard/PaymentDonut';
import SparkLine from '@/components/dashboard/SparkLine';
import { EmptyState, ErrorBanner } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

export default function DashboardPage({ onNavigate }: { onNavigate?: (page: PageId) => void }) {
  const { showToast } = useToast();
  const [timeframe, setTimeframe] = useState<Timeframe>('7d');
  const [branch, setBranch] = useState('all');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creatingStock, setCreatingStock] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboardData(timeframe, branch);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu Dashboard');
    } finally {
      setLoading(false);
    }
  }, [timeframe, branch]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSuggestRestock() {
    if (creatingStock) return;
    setCreatingStock(true);
    try {
      const products = await getProducts({ stockStatus: 'Sắp hết hàng' });
      const lines = products.slice(0, 5).map((p) => ({
        productId: p.id,
        qty: Math.max(10, p.minStock * 2 - p.stock),
        unitCost: p.costPrice,
      }));
      if (lines.length === 0) {
        showToast('Hiện không có sản phẩm nào sắp hết hàng', 'info');
        return;
      }
      const created = await createStockMovement({
        type: 'Nhập hàng',
        supplier: 'Đề xuất nhập tự động (cảnh báo tồn kho)',
        note: 'Tạo nhanh từ màn hình Dashboard',
        status: 'Nháp',
        lines,
      });
      showToast(`Đã tạo phiếu nhập nháp ${created.id} (${created.itemCount} mặt hàng)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo phiếu nhập đề xuất', 'error');
    } finally {
      setCreatingStock(false);
    }
  }

  const revenue = data ? data.series.reduce((s, pt) => s + pt.revenue, 0) : 0;
  const orders = data ? data.series.reduce((s, pt) => s + pt.orders, 0) : 0;
  const profit = Math.round(revenue * 0.32);
  const aov = orders > 0 ? Math.round(revenue / orders) : 0;

  const spark = (start: number) =>
    data
      ? data.series.map((_, i) => start * (1 + (i / data.series.length) * 0.35) + (i % 3) * start * 0.06)
      : [];

  const kpis = data
    ? [
        { label: 'Doanh thu', value: formatVND(revenue), delta: data.deltas.revenue, color: '#059669', base: revenue / data.series.length },
        { label: 'Lợi nhuận gộp (ước tính)', value: formatVND(profit), delta: data.deltas.profit, color: '#0284c7', base: profit / data.series.length },
        { label: 'Số đơn hàng', value: orders.toLocaleString('vi-VN'), delta: data.deltas.orders, color: '#d97706', base: orders / data.series.length },
        { label: 'Giá trị đơn TB (AOV)', value: formatVND(aov), delta: data.deltas.aov, color: '#64748b', base: aov * 0.85 },
      ]
    : [];

  const maxTopRevenue = data ? Math.max(...data.topProducts.map((t) => t.revenue), 1) : 1;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg border border-slate-200 p-0.5">
          {(Object.keys(TIMEFRAME_LABELS) as Timeframe[]).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors ${
                timeframe === tf ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {TIMEFRAME_LABELS[tf]}
            </button>
          ))}
        </div>
        {timeframe === 'custom' && (
          <div className="flex items-center gap-1.5">
            <input type="date" className="h-9 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:border-emerald-500" aria-label="Từ ngày" />
            <span className="text-slate-400">–</span>
            <input type="date" className="h-9 rounded-lg border border-slate-200 px-2 text-sm focus:outline-none focus:border-emerald-500" aria-label="Đến ngày" />
          </div>
        )}
        <div className="ml-auto relative flex items-center gap-2">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="h-9 pl-3 pr-8 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white appearance-none focus:outline-none focus:border-emerald-500"
          >
            {BRANCHES.map((b) => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* KPI cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 animate-pulse">
              <div className="h-8 w-28 rounded bg-slate-200/70" />
              <div className="h-7 w-36 rounded bg-slate-200/70" />
              <div className="h-8 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {kpis.map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: `${k.color}14` }}>
                    {k.label === 'Doanh thu' && <CircleDollarSign className="h-4 w-4" style={{ color: k.color }} />}
                    {k.label.startsWith('Lợi nhuận') && <Gauge className="h-4 w-4" style={{ color: k.color }} />}
                    {k.label.startsWith('Số đơn') && <ShoppingBag className="h-4 w-4" style={{ color: k.color }} />}
                    {k.label.includes('AOV') && <ReceiptText className="h-4 w-4" style={{ color: k.color }} />}
                  </div>
                  <p className="text-xs text-slate-400 leading-tight">{k.label}</p>
                </div>
                <p className="text-xl font-bold text-slate-900 tabular-nums">{k.value}</p>
                <div className="mt-2">
                  <SparkLine values={spark(k.base)} color={k.color} delta={k.delta} />
                </div>
                <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  so với kỳ trước
                </p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-slate-900 text-sm">Doanh thu &amp; Lợi nhuận</h3>
                <span className="text-xs text-slate-400">{TIMEFRAME_LABELS[timeframe]}</span>
              </div>
              <RevenueChart series={data.series} labelEvery={data.labelEvery} />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="font-semibold text-slate-900 text-sm mb-3">Cơ cấu thanh toán</h3>
              <PaymentDonut slices={data.payments} />
            </div>
          </div>

          {/* Bottom grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Top products */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="font-semibold text-slate-900 text-sm mb-3">Top bán chạy</h3>
              <ul className="space-y-2">
                {data.topProducts.slice(0, 5).map((t, i) => (
                  <li key={t.sku} className="flex items-center gap-3">
                    <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-800 truncate">{t.name}</p>
                      <div className="h-1.5 rounded-full bg-slate-100 mt-1 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.round((t.revenue / maxTopRevenue) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-slate-800 tabular-nums">{formatVND(t.revenue)}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">{t.qty.toLocaleString('vi-VN')} món</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              {/* Alerts */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h3 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
                  <TriangleAlert className="h-4 w-4 text-amber-500" />
                  Cảnh báo tồn kho &amp; hạn sử dụng
                </h3>
                <ul className="space-y-2 mb-3">
                  {data.expiringItems.map((e) => (
                    <li key={e.sku} className="flex items-center justify-between border border-amber-200 bg-amber-50/60 rounded-lg px-3 py-2">
                      <div className="min-w-0 pr-2">
                        <p className="text-sm text-slate-800 truncate">{e.name}</p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          HSD {e.expiry} · còn {e.daysLeft} ngày · tồn {e.stock}
                        </p>
                      </div>
                      <span className={`shrink-0 text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full border ${
                        e.daysLeft <= 3 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-300'
                      }`}>
                        {e.daysLeft <= 3 ? 'Khẩn cấp' : 'Sắp hết hạn'}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={handleSuggestRestock}
                  disabled={creatingStock}
                  className="w-full h-9 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {creatingStock ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                  {creatingStock ? 'Đang tạo phiếu nhập nháp...' : 'Tạo phiếu nhập hàng đề xuất'}
                </button>
              </div>

              {/* Staff performance */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h3 className="font-semibold text-slate-900 text-sm mb-3">Hiệu suất nhân viên</h3>
                <ul className="space-y-2">
                  {data.staff.map((s) => (
                    <li key={s.name} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{s.name}</p>
                        <p className="text-[11px] text-slate-400">{s.role}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-semibold text-slate-800 tabular-nums">{formatVND(s.revenue)}</p>
                        <p className="text-[11px] text-slate-400 tabular-nums">{s.orders.toLocaleString('vi-VN')} đơn</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Recent orders feed */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 text-sm">Đơn hàng gần đây</h3>
              <button
                onClick={() => onNavigate?.('orders')}
                className="text-xs text-emerald-700 font-medium flex items-center gap-1 hover:underline"
              >
                Xem tất cả
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {data.recentOrders.length === 0 ? (
              <EmptyState title="Chưa có đơn hàng nào" />
            ) : (
              <ul className="space-y-1.5">
                {data.recentOrders.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 border border-slate-100 rounded-lg px-3 py-2 hover:bg-slate-50/60 transition-colors">
                    <ReceiptText className="h-4 w-4 text-slate-300 shrink-0" />
                    <span className="text-sm font-medium text-slate-800 tabular-nums">{o.id}</span>
                    <span className="text-xs text-slate-400 truncate hidden sm:block">{o.customerName} · {o.staffName}</span>
                    <span className="ml-auto text-sm font-semibold text-slate-800 tabular-nums">{formatVND(o.total)}</span>
                    <span className="text-xs text-slate-400 tabular-nums shrink-0">{o.time}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
