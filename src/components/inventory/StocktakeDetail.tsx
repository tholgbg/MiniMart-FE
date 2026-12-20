import { useState, useEffect } from 'react';
import { Equal, Loader2, ClipboardCheck } from 'lucide-react';
import type { StocktakeLine, StocktakeSession } from '@/data/mockData';
import { formatVND } from '@/lib/format';

export default function StocktakeDetail({
  session,
  productCost,
  onBalance,
}: {
  session: StocktakeSession;
  productCost: (sku: string) => number;
  onBalance: (sessionId: string, updatedLines: StocktakeLine[]) => Promise<void>;
}) {
  const [lines, setLines] = useState<StocktakeLine[]>(session.lines);
  const [balancing, setBalancing] = useState(false);

  useEffect(() => {
    setLines(session.lines);
  }, [session]);

  const isClosed = session.status === 'Đã chốt';
  const varianceValue = lines.reduce((s, l) => s + (l.actual - l.system) * productCost(l.sku), 0);
  const diffLines = lines.filter((l) => l.actual !== l.system);

  function updateActual(sku: string, val: number) {
    setLines((prev) =>
      prev.map((l) => (l.sku === sku ? { ...l, actual: Math.max(0, val) } : l)),
    );
  }

  async function balance() {
    if (balancing || isClosed) return;
    setBalancing(true);
    try {
      await onBalance(session.id, lines);
    } finally {
      setBalancing(false);
    }
  }

  return (
    <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2 bg-white">
        <ClipboardCheck className="h-4 w-4 text-slate-400" />
        <p className="text-sm font-semibold text-slate-800 tabular-nums">{session.id}</p>
        <p className="text-xs text-slate-400">{session.scope} · {session.date} · {session.createdBy}</p>
        <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border ${
          isClosed
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'
        }`}>
          {session.status}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white">
          <thead>
            <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
              <th className="px-4 py-2 font-medium">Sản phẩm</th>
              <th className="px-4 py-2 font-medium text-right">Tồn hệ thống</th>
              <th className="px-4 py-2 font-medium text-right">Tồn thực tế</th>
              <th className="px-4 py-2 font-medium text-right">Chênh lệch</th>
              <th className="px-4 py-2 font-medium text-right">Giá trị lệch</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => {
              const diff = l.actual - l.system;
              const cost = productCost(l.sku);
              return (
                <tr key={l.sku} className="border-b border-slate-100">
                  <td className="px-4 py-2.5">
                    <p className="text-slate-800">{l.name}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">{l.sku}</p>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{l.system} {l.unit}</td>
                  <td className="px-4 py-2.5 text-right">
                    <input
                      type="number" min={0}
                      value={l.actual}
                      disabled={isClosed || balancing}
                      onChange={(e) => updateActual(l.sku, Number(e.target.value) || 0)}
                      className={`w-20 h-8 rounded-md border px-2 text-sm tabular-nums text-right focus:outline-none focus:border-emerald-500 ${
                        isClosed ? 'border-transparent bg-slate-50 text-slate-500' : 'border-slate-200'
                      }`}
                    />
                  </td>
                  <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                    diff === 0 ? 'text-slate-400' : diff > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}>
                    {diff > 0 ? `+${diff}` : diff}
                  </td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${
                    diff === 0 ? 'text-slate-300' : diff > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}>
                    {diff === 0 ? '—' : formatVND(diff * cost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-500">
          {diffLines.length > 0 ? (
            <>
              <span className="font-semibold tabular-nums">{diffLines.length}</span> dòng lệch ·
              Giá trị chênh lệch:{' '}
              <span className={`font-semibold tabular-nums ${varianceValue < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {formatVND(varianceValue)}
              </span>
            </>
          ) : (
            'Không có chênh lệch — dữ liệu khớp hệ thống'
          )}
        </p>
        <button
          onClick={balance}
          disabled={balancing || isClosed || diffLines.length === 0}
          className="ml-auto h-9 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2 transition-colors"
        >
          {balancing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Equal className="h-4 w-4" />}
          {isClosed ? 'Đã cân bằng kho' : 'Cân bằng kho'}
        </button>
      </div>
    </div>
  );
}
