import { Inbox, Loader2, RefreshCw, AlertCircle } from 'lucide-react';

export function TableSkeletonRows({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-slate-100">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5">
              <div className="h-4 rounded bg-slate-200/70 animate-pulse" style={{ width: `${55 + ((r * 13 + c * 17) % 40)}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-2.5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-2 animate-pulse">
          <div className="h-20 rounded-lg bg-slate-200/70" />
          <div className="h-4 w-4/5 rounded bg-slate-200/70" />
          <div className="h-3 w-1/2 rounded bg-slate-100" />
          <div className="h-4 w-2/3 rounded bg-slate-200/70" />
        </div>
      ))}
    </div>
  );
}

export function InlineSpinner({ label = 'Đang tải dữ liệu...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title = 'Chưa có dữ liệu',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-4 flex flex-col items-center justify-center text-center text-slate-400">
      <div className="h-11 w-11 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
        <Inbox className="h-5 w-5 text-slate-400" />
      </div>
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {description && <p className="text-xs text-slate-400 mt-1 max-w-xs">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-3 text-sm text-rose-700">
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="h-8 px-3 rounded-lg bg-white border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-100 flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Thử lại
        </button>
      )}
    </div>
  );
}
