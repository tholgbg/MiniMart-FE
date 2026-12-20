import { useState, useRef, useEffect } from 'react';
import {
  Search, ScanBarcode, Coffee, ChevronDown, LogOut, UserRound, Menu, ReceiptText, Loader2,
} from 'lucide-react';
import { ROLE_LABEL, type Role, type ShiftInfo, type User } from '@/data/mockData';

interface TopBarProps {
  user: User;
  shift: ShiftInfo | null;
  switching?: boolean;
  onSwitchRole: (role: Role) => void;
  onLogout: () => void;
  onOpenMobileNav: () => void;
}

export default function TopBar({
  user,
  shift,
  switching = false,
  onSwitchRole,
  onLogout,
  onOpenMobileNav,
}: TopBarProps) {
  const [roleOpen, setRoleOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const role = user.role;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setRoleOpen(false);
        setUserOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <header ref={wrapRef} className="h-16 bg-white border-b border-slate-200 flex items-center gap-3 px-4 lg:px-6 shrink-0">
      <button
        onClick={onOpenMobileNav}
        className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100"
        aria-label="Mở menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Quick search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Tìm nhanh SKU / mã vạch / tên hàng..."
          className="w-full h-10 pl-9 pr-16 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition-colors"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
          <ScanBarcode className="h-4 w-4" />
          F2
        </span>
      </div>

      <div className="flex-1" />

      {/* Shift badge */}
      {shift && (
        <div className="hidden md:flex items-center gap-2 h-10 px-3 rounded-lg bg-emerald-50 border border-emerald-200">
          <Coffee className="h-4 w-4 text-emerald-700" />
          <span className="text-sm font-medium text-emerald-800">
            {shift.label} {shift.open ? 'đang mở' : 'đã đóng'}
          </span>
          <span className="text-xs text-emerald-600 tabular-nums">· {shift.startedAt}</span>
        </div>
      )}

      {/* Role switcher */}
      <div className="relative">
        <button
          onClick={() => { setRoleOpen(!roleOpen); setUserOpen(false); }}
          disabled={switching}
          className="h-10 px-3 rounded-lg border border-slate-200 flex items-center gap-2 text-sm hover:bg-slate-50 disabled:opacity-60 transition-colors"
        >
          <span className="hidden sm:inline text-slate-400">Vai trò:</span>
          <span className="font-semibold text-slate-800 tabular-nums">{ROLE_LABEL[role]}</span>
          {switching ? (
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>
        {roleOpen && (
          <div className="absolute right-0 top-12 w-48 bg-white border border-slate-200 rounded-xl py-1.5 z-30 shadow-sm">
            {(['SALE', 'ADMIN'] as Role[]).map((r) => (
              <button
                key={r}
                onClick={() => { onSwitchRole(r); setRoleOpen(false); }}
                className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-slate-50 transition-colors ${
                  r === role ? 'text-emerald-700 font-semibold' : 'text-slate-600'
                }`}
              >
                <span className="tabular-nums">{ROLE_LABEL[r]}</span>
                {r === role && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* User profile */}
      <div className="relative">
        <button
          onClick={() => { setUserOpen(!userOpen); setRoleOpen(false); }}
          className="h-10 pl-1.5 pr-2.5 rounded-lg border border-slate-200 flex items-center gap-2 hover:bg-slate-50 transition-colors"
        >
          <span className="h-7 w-7 rounded-full bg-slate-800 text-white text-xs font-semibold flex items-center justify-center">
            {user.initials}
          </span>
          <span className="hidden sm:block text-left leading-tight">
            <span className="block text-sm font-medium text-slate-800">{user.name}</span>
            <span className="block text-[11px] text-slate-400">{user.title}</span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </button>
        {userOpen && (
          <div className="absolute right-0 top-12 w-52 bg-white border border-slate-200 rounded-xl py-1.5 z-30 shadow-sm">
            <div className="px-4 py-2 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-400">{user.title} · {ROLE_LABEL[role]}</p>
            </div>
            <button className="w-full text-left px-4 py-2 text-sm text-slate-600 flex items-center gap-2 hover:bg-slate-50 transition-colors">
              <UserRound className="h-4 w-4 text-slate-400" />
              Hồ sơ cá nhân
            </button>
            <button className="w-full text-left px-4 py-2 text-sm text-slate-600 flex items-center gap-2 hover:bg-slate-50 transition-colors">
              <ReceiptText className="h-4 w-4 text-slate-400" />
              {shift ? `${shift.label} (${shift.startedAt})` : 'Ca làm việc của tôi'}
            </button>
            <div className="border-t border-slate-100 mt-1 pt-1">
              <button
                onClick={() => { setUserOpen(false); onLogout(); }}
                className="w-full text-left px-4 py-2 text-sm text-rose-600 flex items-center gap-2 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
