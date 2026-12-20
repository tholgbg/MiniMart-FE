import { Store, ShoppingBasket, ShieldCheck, ArrowRight, Barcode, Loader2 } from 'lucide-react';
import { STORE_NAME, type Role } from '@/data/mockData';

const ROLES: { role: Role; label: string; desc: string; icon: typeof ShoppingBasket }[] = [
  {
    role: 'SALE',
    label: 'SALE',
    desc: 'Thu ngân — bán hàng tại quầy và quản lý đơn hàng',
    icon: ShoppingBasket,
  },
  {
    role: 'ADMIN',
    label: 'ADMIN',
    desc: 'Quản lý — toàn bộ kho, khách hàng và thiết lập',
    icon: ShieldCheck,
  },
];

export default function LoginScreen({
  storeName = STORE_NAME,
  loading = false,
  onEnter,
}: {
  storeName?: string;
  loading?: boolean;
  onEnter: (role: Role) => void;
}) {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white border border-slate-200 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-11 w-11 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">{storeName}</p>
              <p className="text-sm text-slate-500">Hệ thống POS &amp; quản lý cửa hàng</p>
            </div>
          </div>

          <div className="my-6 border-t border-slate-200" />

          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Chọn vai trò để đăng nhập
          </p>

          <div className="space-y-3">
            {ROLES.map(({ role, label, desc, icon: Icon }) => (
              <button
                key={role}
                disabled={loading}
                onClick={() => onEnter(role)}
                className="w-full group text-left border border-slate-200 rounded-xl px-4 py-3.5 flex items-center gap-4 hover:border-emerald-500 hover:bg-emerald-50/50 disabled:opacity-60 disabled:pointer-events-none transition-colors"
              >
                <div className="h-10 w-10 rounded-lg bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center transition-colors">
                  <Icon className="h-5 w-5 text-slate-600 group-hover:text-emerald-700 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 tabular-nums tracking-wide">{label}</p>
                  <p className="text-sm text-slate-500">{desc}</p>
                </div>
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                ) : (
                  <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                )}
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-slate-400 justify-center">
            <Barcode className="h-3.5 w-3.5" />
            <span>Màn hình demo — quét mã vạch ở thanh tìm kiếm sau khi vào hệ thống</span>
          </div>
        </div>
      </div>
    </div>
  );
}
