import { useState, useEffect, useRef } from 'react';
import { UserRound, Search, Star, X, Users, Loader2 } from 'lucide-react';
import { WALKIN_ID, WALK_IN_CUSTOMER, type Customer } from '@/data/mockData';

export default function CustomerSelector({
  customers,
  loading = false,
  customer,
  onChange,
}: {
  customers: Customer[];
  loading?: boolean;
  customer: Customer;
  onChange: (c: Customer) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const results = customers.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''));
  });

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white flex items-center gap-2 hover:border-slate-300 focus:outline-none focus:border-emerald-500 transition-colors"
      >
        <UserRound className="h-4 w-4 text-slate-400 shrink-0" />
        <span className="text-sm text-slate-800 font-medium truncate">{customer.name}</span>
        {customer.id !== WALKIN_ID && (
          <span className="flex items-center gap-1 shrink-0 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 tabular-nums">
            <Star className="h-3 w-3" />
            {customer.points.toLocaleString('vi-VN')} điểm
          </span>
        )}
        {customer.id === WALKIN_ID && (
          <span className="ml-auto text-xs text-slate-400 flex items-center gap-1">
            {loading && <Loader2 className="h-3 w-3 animate-spin" />}
            Chọn khách ▾
          </span>
        )}
      </button>

      {open && (
        <div className="absolute z-30 left-0 right-0 top-11 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc số điện thoại..."
                className="w-full h-8 pl-8 pr-2 rounded-md border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto">
            <button
              onClick={() => { onChange(WALK_IN_CUSTOMER); setOpen(false); setQuery(''); }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 transition-colors ${
                customer.id === WALKIN_ID ? 'text-emerald-700 font-semibold' : 'text-slate-600'
              }`}
            >
              <Users className="h-4 w-4 text-slate-400" />
              Khách lẻ
            </button>
            {loading ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang tải khách hàng...
              </div>
            ) : (
              results.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { onChange(c); setOpen(false); setQuery(''); }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-50 transition-colors ${
                    customer.id === c.id ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'
                  }`}
                >
                  <span className="flex flex-col items-start leading-tight">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-[11px] text-slate-400 tabular-nums">{c.phone}</span>
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-amber-700 tabular-nums">
                    <Star className="h-3 w-3" />
                    {c.points.toLocaleString('vi-VN')}
                  </span>
                </button>
              ))
            )}
            {!loading && results.length === 0 && (
              <p className="px-3 py-3 text-xs text-slate-400 text-center">Không tìm thấy khách hàng</p>
            )}
          </div>
          {customer.id !== WALKIN_ID && (
            <button
              onClick={() => { onChange(WALK_IN_CUSTOMER); setOpen(false); }}
              className="w-full border-t border-slate-100 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-1.5 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              Bỏ chọn, về Khách lẻ
            </button>
          )}
        </div>
      )}
    </div>
  );
}
