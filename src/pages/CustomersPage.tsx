import { useMemo, useState, useEffect, useCallback } from 'react';
import {
  Users, Star, UserPlus, Coins, Search, Eye, Pencil, Plus,
} from 'lucide-react';
import { WALKIN_ID, type Customer, type Tier } from '@/data/mockData';
import {
  adjustLoyaltyPoints,
  getCustomers,
  getSettings,
  upsertCustomer,
} from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import CustomerDetailDrawer from '@/components/customers/CustomerDetailDrawer';
import PointsModal from '@/components/customers/PointsModal';
import CustomerEditModal from '@/components/customers/CustomerEditModal';
import { EmptyState, ErrorBanner, TableSkeletonRows } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

const SEGMENTS = ['Tất cả', 'Khách lẻ', 'Thân thiết', 'VIP', 'Có công nợ'] as const;

const TIER_STYLE: Record<Tier, string> = {
  'Kim cương': 'bg-sky-50 text-sky-700 border-sky-200',
  'Vàng': 'bg-amber-50 text-amber-700 border-amber-200',
  'Bạc': 'bg-slate-100 text-slate-600 border-slate-200',
  'Thân thiết': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function CustomersPage() {
  const { showToast } = useToast();
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [filtered, setFiltered] = useState<Customer[]>([]);
  const [pointRate, setPointRate] = useState(10000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<(typeof SEGMENTS)[number]>('Tất cả');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pointsMode, setPointsMode] = useState<'add' | 'subtract' | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [all, list, st] = await Promise.all([
        getCustomers(),
        getCustomers({ query, segment }),
        getSettings(),
      ]);
      setAllCustomers(all);
      setFiltered(list);
      setPointRate(st.pointRate || 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khách hàng');
    } finally {
      setLoading(false);
    }
  }, [query, segment]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const kpis = useMemo(() => {
    const active = allCustomers.filter((c) => c.id !== WALKIN_ID);
    return {
      total: active.length,
      vip: active.filter((c) => c.tier === 'Vàng' || c.tier === 'Kim cương').length,
      newThisMonth: active.filter((c) => c.orders <= 3).length,
      points: active.reduce((s, c) => s + c.points, 0),
    };
  }, [allCustomers]);

  const detail = allCustomers.find((c) => c.id === detailId) ?? null;

  async function applyPoints(points: number, reason: string) {
    if (!detail || !pointsMode) return;
    const delta = pointsMode === 'add' ? points : -points;
    const updated = await adjustLoyaltyPoints(detail.id, delta, reason);
    showToast(
      `${pointsMode === 'add' ? 'Cộng' : 'Trừ'} ${points.toLocaleString('vi-VN')} điểm cho ${updated.name} (còn ${updated.points.toLocaleString('vi-VN')} điểm)`,
    );
    setPointsMode(null);
    await loadCustomers();
  }

  async function saveCustomer(payload: Omit<Customer, 'id'> & { id?: string }) {
    const saved = await upsertCustomer(payload);
    setEditOpen(false);
    showToast(`Đã lưu khách hàng "${saved.name}"`);
    await loadCustomers();
  }

  const kpiCards = [
    { label: 'Tổng khách hàng', value: kpis.total.toLocaleString('vi-VN'), icon: Users, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
    { label: 'Khách VIP / Kim cương', value: kpis.vip.toLocaleString('vi-VN'), icon: Star, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Khách mới tháng này', value: kpis.newThisMonth.toLocaleString('vi-VN'), icon: UserPlus, tone: 'text-sky-700 bg-sky-50 border-sky-200' },
    { label: 'Điểm đang lưu hành', value: kpis.points.toLocaleString('vi-VN'), icon: Coins, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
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

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên / SĐT / mã khách..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {SEGMENTS.map((s) => (
            <button
              key={s}
              onClick={() => setSegment(s)}
              className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium transition-colors ${
                segment === s
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          onClick={() => { setDetailId(null); setEditOpen(true); }}
          className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1.5 ml-auto shrink-0"
        >
          <Plus className="h-4 w-4" />
          Thêm khách hàng
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadCustomers} />}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-2.5 font-medium">Tên khách</th>
                <th className="px-4 py-2.5 font-medium">SĐT</th>
                <th className="px-4 py-2.5 font-medium">Hạng</th>
                <th className="px-4 py-2.5 font-medium text-right">Điểm</th>
                <th className="px-4 py-2.5 font-medium text-right">Tổng chi tiêu</th>
                <th className="px-4 py-2.5 font-medium text-right">Số đơn</th>
                <th className="px-4 py-2.5 font-medium">Lần mua gần nhất</th>
                <th className="px-4 py-2.5 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeletonRows rows={6} cols={8} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title="Không có khách hàng nào khớp bộ lọc"
                      description="Thử tìm theo số điện thoại khác hoặc thêm khách hàng mới."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{c.name}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">{c.id}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{c.phone}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs ${TIER_STYLE[c.tier]}`}>
                        {c.tier}
                      </span>
                      {c.debt > 0 && (
                        <span className="ml-1 inline-flex px-2 py-0.5 rounded-full border text-xs bg-rose-50 text-rose-700 border-rose-200 tabular-nums">
                          Nợ {formatVND(c.debt)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-700 tabular-nums">
                      {c.points.toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">{formatVND(c.totalSpent)}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{c.orders}</td>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{c.lastPurchase}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailId(c.id)}
                          title="Xem chi tiết"
                          className="p-1.5 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => { setDetailId(c.id); setEditOpen(true); }}
                          title="Chỉnh sửa"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 border-t border-slate-200 text-xs text-slate-400 tabular-nums">
          {filtered.length} / {allCustomers.length} khách hàng
        </div>
      </div>

      {detail && !editOpen && (
        <CustomerDetailDrawer
          customer={detail}
          onClose={() => setDetailId(null)}
          onAdjustPoints={(m) => setPointsMode(m)}
          onEdit={() => setEditOpen(true)}
        />
      )}

      {detail && pointsMode && (
        <PointsModal
          customer={detail}
          mode={pointsMode}
          pointRate={pointRate}
          onClose={() => setPointsMode(null)}
          onSave={applyPoints}
        />
      )}

      {editOpen && (
        <CustomerEditModal
          customer={detail}
          onClose={() => setEditOpen(false)}
          onSave={saveCustomer}
        />
      )}
    </div>
  );
}
