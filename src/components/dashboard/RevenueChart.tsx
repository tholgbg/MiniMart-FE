import { useState } from 'react';
import { formatVND } from '@/lib/format';
import type { SeriesPoint } from '@/data/mockData';

const W = 640;
const H = 220;
const PAD = { top: 14, right: 10, bottom: 24, left: 10 };

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cx = (prev.x + curr.x) / 2;
    d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

export default function RevenueChart({
  series,
  labelEvery,
}: {
  series: SeriesPoint[];
  labelEvery: number;
}) {
  const maxRevenue = Math.max(...series.map((s) => s.revenue)) * 1.1 || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const toPts = (key: 'revenue' | 'profit') =>
    series.map((s, i) => ({
      x: PAD.left + (i / Math.max(1, series.length - 1)) * innerW,
      y: PAD.top + innerH - ((key === 'revenue' ? s.revenue : s.revenue * 0.32) / maxRevenue) * innerH,
    }));

  const revPts = toPts('revenue');
  const profPts = toPts('profit');
  const revLine = smoothPath(revPts);
  const profLine = smoothPath(profPts);
  const areaPath = `${revLine} L ${revPts[revPts.length - 1].x} ${PAD.top + innerH} L ${revPts[0].x} ${PAD.top + innerH} Z`;

  const [hover, setHover] = useState<number | null>(null);
  const hoverPt = hover !== null ? series[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ doanh thu và lợi nhuận">
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* gridlines */}
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={PAD.left}
            x2={W - PAD.right}
            y1={PAD.top + innerH * (1 - f)}
            y2={PAD.top + innerH * (1 - f)}
            stroke="#e2e8f0"
            strokeDasharray="3 4"
          />
        ))}

        <path d={areaPath} fill="url(#revGrad)" />
        <path d={revLine} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
        <path d={profLine} fill="none" stroke="#0284c7" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />

        {/* x labels */}
        {series.map((s, i) =>
          i % labelEvery === 0 ? (
            <text
              key={s.label}
              x={revPts[i].x}
              y={H - 6}
              textAnchor="middle"
              className="fill-slate-400"
              fontSize="10"
            >
              {s.label}
            </text>
          ) : null,
        )}

        {/* hover targets */}
        {series.map((_, i) => (
          <rect
            key={i}
            x={PAD.left + (i - 0.5) * (innerW / Math.max(1, series.length - 1))}
            y={PAD.top}
            width={innerW / Math.max(1, series.length - 1)}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}

        {hover !== null && (
          <>
            <line
              x1={revPts[hover].x}
              x2={revPts[hover].x}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="#94a3b8"
              strokeDasharray="2 3"
            />
            <circle cx={revPts[hover].x} cy={revPts[hover].y} r="4" fill="#059669" stroke="white" strokeWidth="2" />
            <circle cx={profPts[hover].x} cy={profPts[hover].y} r="3.5" fill="#0284c7" stroke="white" strokeWidth="2" />
          </>
        )}
      </svg>

      {hoverPt && (
        <div
          className="pointer-events-none absolute top-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-sm"
          style={{ left: `${(revPts[hover!].x / W) * 100}%`, transform: 'translateX(-50%)' }}
        >
          <p className="font-semibold text-slate-800">{hoverPt.label}</p>
          <p className="text-emerald-700 tabular-nums">DT: {formatVND(hoverPt.revenue)}</p>
          <p className="text-sky-700 tabular-nums">LN: {formatVND(Math.round(hoverPt.revenue * 0.32))}</p>
          <p className="text-slate-400 tabular-nums">{hoverPt.orders} đơn</p>
        </div>
      )}

      <div className="mt-1 flex items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Doanh thu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Lợi nhuận gộp (ước tính)
        </span>
      </div>
    </div>
  );
}
