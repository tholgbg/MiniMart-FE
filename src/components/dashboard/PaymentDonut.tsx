import { formatVND } from '@/lib/format';
import type { PaymentSlice } from '@/data/mockData';

export default function PaymentDonut({ slices }: { slices: PaymentSlice[] }) {
  const total = slices.reduce((s, p) => s + p.amount, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="Cơ cấu phương thức thanh toán">
        {slices.map((s) => {
          const frac = s.amount / total;
          const dash = frac * C;
          const el = (
            <circle
              key={s.method}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth="20"
              strokeDasharray={`${dash} ${C - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          );
          offset += dash;
          return el;
        })}
        <text x="70" y="66" textAnchor="middle" fontSize="10" className="fill-slate-400">
          Tổng DT
        </text>
        <text x="70" y="82" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-slate-800">
          {formatVND(total)}
        </text>
      </svg>

      <ul className="space-y-2 min-w-0">
        {slices.map((s) => (
          <li key={s.method} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="text-slate-600 truncate">{s.method}</span>
            <span className="ml-auto font-semibold text-slate-800 tabular-nums pl-3">
              {Math.round((s.amount / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
