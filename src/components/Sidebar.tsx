import { Store, X, PanelLeftClose, LayoutDashboard, ShoppingCart, ReceiptText, Package, Users, Settings } from 'lucide-react';
import { ROLE_LABEL, STORE_NAME, type NavItem, type PageId, type Role } from '@/data/mockData';

const ICONS: Record<PageId, typeof Store> = {
  dashboard: LayoutDashboard,
  pos: ShoppingCart,
  orders: ReceiptText,
  inventory: Package,
  customers: Users,
  settings: Settings,
};

interface SidebarProps {
  items: NavItem[];
  active: string;
  role: Role;
  storeName?: string;
  collapsed: boolean;
  mobileOpen: boolean;
  onNavigate: (id: string) => void;
  onCollapse: () => void;
  onCloseMobile: () => void;
}

function NavButton({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate: (id: string) => void;
}) {
  const Icon = ICONS[item.id as PageId] ?? Store;
  return (
    <button
      onClick={() => onNavigate(item.id)}
      title={collapsed ? item.label : undefined}
      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
        active
          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          : 'text-slate-600 hover:bg-slate-100 border border-transparent'
      }`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  );
}

export default function Sidebar({
  items,
  active,
  role,
  storeName = STORE_NAME,
  collapsed,
  mobileOpen,
  onNavigate,
  onCollapse,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 bg-white border-r border-slate-200 flex flex-col transition-all duration-200
          ${collapsed ? 'lg:w-16' : 'lg:w-60'} w-60
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="h-16 flex items-center gap-2.5 px-4 border-b border-slate-200 shrink-0">
          <div className="h-9 w-9 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
            <Store className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">{storeName}</p>
              <p className="text-[11px] text-slate-400">Chi nhánh Q.1, TP.HCM</p>
            </div>
          )}
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {items.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              active={active === item.id}
              collapsed={collapsed}
              onNavigate={(id) => {
                onNavigate(id);
                onCloseMobile();
              }}
            />
          ))}
        </nav>

        {/* Role badge + collapse */}
        <div className="border-t border-slate-200 p-3 space-y-2 shrink-0">
          <div
            className={`flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
            {!collapsed && (
              <span className="text-xs text-slate-500">
                Vai trò: <span className="font-semibold text-slate-800 tabular-nums">{ROLE_LABEL[role]}</span>
              </span>
            )}
          </div>
          <button
            onClick={onCollapse}
            className="hidden lg:flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <PanelLeftClose className="h-4 w-4" />
            {!collapsed && <span>Thu gọn menu</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
