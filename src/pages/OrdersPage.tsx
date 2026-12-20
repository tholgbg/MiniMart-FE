import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search, Download, Eye, Printer, Undo2, ReceiptText, CircleDollarSign,
  Clock3, Ban, CalendarDays,
} from 'lucide-react';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Role,
} from '@/data/mockData';
import { getOrders, refundOrCancelOrder } from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import OrderDetailDrawer from '@/components/orders/OrderDetailDrawer';
import RefundModal from '@/components/orders/RefundModal';
import { EmptyState, ErrorBanner, TableSkeletonRows } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

const STATUS_TABS: ('Tất cả' | OrderStatus)[] = ['Tất cả', ...ORDER_STATUSES];
const PAYMENT_FILTERS: ('Tất cả' | PaymentMethod)[] = ['Tất cả', ...PAYMENT_METHODS];

const STATUS_STYLE: Record<OrderStatus, string> = {
  'Hoàn tất': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Đang xử lý': 'bg-sky-50 text-sky-700 border-sky-200',
  'Chờ thanh toán': 'bg-amber-50 text-amber-700 border-amber-200',
  'Chờ duyệt hủy': 'bg-orange-50 text-orange-700 border-orange-200',
  'Đã hủy': 'bg-rose-50 text-rose-700 border-rose-200',
  'Hoàn tiền': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function OrdersPage({ role = 'SALE' }: { role?: Role }) {
  const { showToast } = useToast();
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [statusTab, setStatusTab] = useState<'Tất cả' | OrderStatus>('Tất cả');
  const [paymentFilter, setPaymentFilter] = useState<'Tất cả' | PaymentMethod>('Tất cả');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [refundId, setRefundId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [all, f] = await Promise.all([
        getOrders(),
        getOrders({
          query,
          status: statusTab,
          payment: paymentFilter,
          dateFrom,
          dateTo,
        }),
      ]);
      setAllOrders(all);
      setFiltered(f);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [query, statusTab, paymentFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const kpis = useMemo(() => {
    const net = allOrders
      .flatMap((o) => o.payments)
      .reduce((s, p) => s + p.amount, 0);
    return {
      total: allOrders.length,
      revenue: net,
      pending: allOrders.filter(
        (o) => o.status === 'Đang xử lý' || o.status === 'Chờ thanh toán' || o.status === 'Chờ duyệt hủy',
      ).length,
      canceled: allOrders.filter((o) => o.status === 'Đã hủy' || o.status === 'Hoàn tiền').length,
    };
  }, [allOrders]);

  function exportCsv() {
    const header = [
      'Mã đơn', 'Ngày', 'Giờ', 'Khách hàng', 'Điện thoại', 'Nhân viên', 'Kênh',
      'Tạm tính', 'Giảm giá', 'Điểm', 'Tổng tiền', 'Phương thức', 'Trạng thái',
    ];
    const rows = filtered.map((o) => [
      o.id, o.date, o.time, o.customerName, o.phone, o.staffName, o.channel,
      o.subtotal, o.discount, o.pointsUsed, o.total, o.payment, o.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don-hang-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${filtered.length} đơn hàng ra CSV`, 'info');
  }

  async function handleRefundConfirm(reason: string) {
    if (!refundId) return;
    const res = await refundOrCancelOrder(refundId, reason, role);
    showToast(res.message, res.outcome === 'APPROVED' ? 'success' : 'info');
    setRefundId(null);
    setDetailId(null);
    await fetchOrders();
  }

  const detailOrder = allOrders.find((o) => o.id === detailId) ?? null;
  const refundOrder = allOrders.find((o) => o.id === refundId) ?? null;
  const isAdmin = role === 'ADMIN';

  const kpiCards = [
    { label: 'Tổng đơn hôm nay', value: String(kpis.total), icon: ReceiptText, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
    { label: 'Doanh thu thực nhận', value: formatVND(kpis.revenue), icon: CircleDollarSign, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'Đơn chờ xử lý / duyệt', value: String(kpis.pending), icon: Clock3, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Đơn hủy / Hoàn tiền', value: String(kpis.canceled), icon: Ban, tone: 'text-rose-700 bg-rose-50 border-rose-200' },
  ];

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {kpiCards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3">
            <div className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400">{label}</p>
              <p className="text-lg font-semibold text-slate-900 tabular-nums mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm mã đơn / tên hoặc số điện thoại khách..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
            className="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 bg-white focus:outline-none focus:border-emerald-500"
          >
            {PAYMENT_FILTERS.map((p) => (
              <option key={p} value={p}>{p === 'Tất cả' ? 'Phương thức: Tất cả' : p}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 px-2 text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
              aria-label="Từ ngày"
            />
            <span className="text-slate-400 text-sm">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 px-2 text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
              aria-label="Đến ngày"
            />
          </div>
          <button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="h-10 px-4 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <Download className="h-4 w-4" />
            Xuất CSV
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setStatusTab(t)}
              className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium transition-colors ${
                statusTab === t
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchOrders} />}

      {/* Data table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-2.5 font-medium">Mã đơn</th>
                <th className="px-4 py-2.5 font-medium">Thời gian</th>
                <th className="px-4 py-2.5 font-medium">Khách hàng</th>
                <th className="px-4 py-2.5 font-medium">Nhân viên</th>
                <th className="px-4 py-2.5 font-medium">Kênh</th>
                <th className="px-4 py-2.5 font-medium text-right">Tổng tiền</th>
                <th className="px-4 py-2.5 font-medium">Phương thức</th>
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
                    <EmptyState
                      title="Không có đơn hàng nào khớp bộ lọc"
                      description="Thử thay đổi từ khóa tìm kiếm, trạng thái hoặc khoảng thời gian."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const canAction =
                    o.status === 'Hoàn tất' ||
                    o.status === 'Đang xử lý' ||
                    o.status === 'Chờ thanh toán' ||
                    (isAdmin && o.status === 'Chờ duyệt hủy');
                  return (
                    <tr key={o.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-800 tabular-nums">{o.id}</td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums">
                        {o.time}
                        <span className="text-slate-300"> · {o.date}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-slate-800">{o.customerName}</span>
                        {o.phone !== '—' && <span className="block text-[11px] text-slate-400 tabular-nums">{o.phone}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{o.staffName}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${
                          o.channel === 'POS'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}>
                          {o.channel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">{formatVND(o.total)}</td>
                      <td className="px-4 py-3 text-slate-500">{o.payment}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs ${STATUS_STYLE[o.status]}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setDetailId(o.id)}
                            title="Xem chi tiết"
                            className="p-1.5 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => showToast(`Đang gửi ${o.id} tới máy in hóa đơn...`, 'info')}
                            title="In hóa đơn"
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          {canAction && (
                            <button
                              onClick={() => setRefundId(o.id)}
                              title={isAdmin ? 'Hủy / Hoàn tiền' : 'Gửi yêu cầu hủy / hoàn tiền (cần ADMIN duyệt)'}
                              className={`p-1.5 rounded-md transition-colors ${
                                isAdmin
                                  ? 'text-rose-500 hover:bg-rose-50'
                                  : 'text-slate-300 hover:text-amber-600 hover:bg-amber-50'
                              }`}
                            >
                              <Undo2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-400">
          <span className="tabular-nums">{filtered.length} / {allOrders.length} đơn</span>
          <span className="tabular-nums">
            Tổng khớp: {formatVND(filtered.reduce((s, o) => s + o.total, 0))}
          </span>
        </div>
      </div>

      {detailOrder && (
        <OrderDetailDrawer
          order={detailOrder}
          role={role}
          onClose={() => setDetailId(null)}
          onRefund={() => setRefundId(detailOrder.id)}
          onPrint={() => showToast(`Đang gửi ${detailOrder.id} tới máy in hóa đơn...`, 'info')}
        />
      )}

      {refundOrder && (
        <RefundModal
          order={refundOrder}
          role={role}
          onClose={() => setRefundId(null)}
          onConfirm={handleRefundConfirm}
        />
      )}
    </div>
  );
}
