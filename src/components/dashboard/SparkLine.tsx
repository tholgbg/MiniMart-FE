import { TrendingUp, TrendingDown } from 'lucide-react';

export default function SparkLine({
  values,
  color,
  delta,
}: {
  values: number[];
  color: string;
  delta: number;
}) {
  const W = 96;
  const H = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * W,
    y: H - 3 - ((v - min) / range) * (H - 6),
  }));
  const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const up = delta >= 0;

  return (
    <div className="flex items-end justify-between gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-24" aria-hidden="true">
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span
        className={`flex items-center gap-0.5 text-xs font-semibold tabular-nums ${
          up ? 'text-emerald-600' : 'text-rose-600'
        }`}
      >
        {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
        {up ? '+' : ''}
        {delta.toFixed(1)}%
      </span>
    </div>
  );
}
