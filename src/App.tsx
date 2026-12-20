import { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import LoginScreen from '@/components/LoginScreen';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import { ToastProvider, useToast } from '@/components/Toast';
import DashboardPage from '@/pages/DashboardPage';
import PosPage from '@/pages/PosPage';
import OrdersPage from '@/pages/OrdersPage';
import InventoryPage from '@/pages/InventoryPage';
import CustomersPage from '@/pages/CustomersPage';
import SettingsPage from '@/pages/SettingsPage';
import PlaceholderPage from '@/pages/PlaceholderPage';
import {
  PAGE_META,
  STORE_NAME,
  pagesForRole,
  type PageId,
  type Role,
  type ShiftInfo,
  type StoreSettings,
  type User,
} from '@/data/mockData';
import {
  getCurrentShift,
  getCurrentUser,
  getSettings,
  loginByRole,
  logout,
} from '@/services/mockApi';

function AppShell() {
  const { showToast } = useToast();
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [shift, setShift] = useState<ShiftInfo | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [page, setPage] = useState<PageId>('pos');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  const loadShellContext = useCallback(async () => {
    const [u, sh, st] = await Promise.all([
      getCurrentUser(),
      getCurrentShift(),
      getSettings(),
    ]);
    setUser(u);
    setShift(sh);
    setSettings(st);
    if (u) {
      setPage((prev) => {
        const allowed = pagesForRole(u.role);
        return allowed.some((i) => i.id === prev) ? prev : u.role === 'ADMIN' ? 'dashboard' : 'pos';
      });
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await loadShellContext();
      } catch {
        // Fallback silently on boot
      } finally {
        if (alive) setBooting(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadShellContext]);

  const role: Role | null = user?.role ?? null;
  const navItems = role ? pagesForRole(role) : [];

  useEffect(() => {
    if (role && !navItems.some((i) => i.id === page)) {
      setPage(role === 'ADMIN' ? 'dashboard' : 'pos');
    }
  }, [role, page, navItems]);

  async function handleEnter(nextRole: Role) {
    setAuthLoading(true);
    try {
      const loggedIn = await loginByRole(nextRole);
      const [sh, st] = await Promise.all([getCurrentShift(), getSettings()]);
      setUser(loggedIn);
      setShift(sh);
      setSettings(st);
      setPage(nextRole === 'ADMIN' ? 'dashboard' : 'pos');
      showToast(`Đã đăng nhập với vai trò ${nextRole} (${loggedIn.name})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đăng nhập thất bại', 'error');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSwitchRole(nextRole: Role) {
    if (nextRole === role) return;
    setAuthLoading(true);
    try {
      const loggedIn = await loginByRole(nextRole);
      const sh = await getCurrentShift();
      setUser(loggedIn);
      setShift(sh);
      showToast(`Đã chuyển sang vai trò ${nextRole} — ${loggedIn.name}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể chuyển vai trò', 'error');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    setAuthLoading(true);
    try {
      await logout();
      setUser(null);
      showToast('Đã đăng xuất', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đăng xuất thất bại', 'error');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleDataReset() {
    setDataVersion((v) => v + 1);
    const activeRole = role ?? 'ADMIN';
    const loggedIn = await loginByRole(activeRole);
    const [sh, st] = await Promise.all([getCurrentShift(), getSettings()]);
    setUser(loggedIn);
    setShift(sh);
    setSettings(st);
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="text-sm">Đang khởi tạo {STORE_NAME}...</p>
      </div>
    );
  }

  if (!user || !role) {
    return <LoginScreen storeName={settings?.name ?? STORE_NAME} loading={authLoading} onEnter={handleEnter} />;
  }

  const meta = PAGE_META[page];
  const storeName = settings?.name ?? STORE_NAME;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar
          items={navItems}
          active={page}
          role={role}
          storeName={storeName}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onNavigate={(id) => setPage(id as PageId)}
          onCollapse={() => setCollapsed((c) => !c)}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            user={user}
            shift={shift}
            switching={authLoading}
            onSwitchRole={handleSwitchRole}
            onLogout={handleLogout}
            onOpenMobileNav={() => setMobileOpen(true)}
          />
          <main className="flex-1 p-4 lg:p-6 min-h-0">
            <div className="mb-4">
              <h1 className="text-xl font-semibold text-slate-900">{meta.title}</h1>
              <p className="text-sm text-slate-500">{meta.desc}</p>
            </div>
            {page === 'dashboard' && (
              <DashboardPage key={`dash-${dataVersion}`} onNavigate={(p) => setPage(p)} />
            )}
            {page === 'pos' && (
              <PosPage key={`pos-${dataVersion}-${role}`} role={role} currentUser={user} />
            )}
            {page === 'orders' && (
              <OrdersPage key={`orders-${dataVersion}`} role={role} />
            )}
            {page === 'inventory' && (
              <InventoryPage key={`inv-${dataVersion}`} />
            )}
            {page === 'customers' && (
              <CustomersPage key={`cust-${dataVersion}`} />
            )}
            {page === 'settings' && (
              <SettingsPage
                key={`set-${dataVersion}`}
                onSettingsUpdated={(s) => setSettings(s)}
                onDataReset={handleDataReset}
              />
            )}
            {navItems.length === 0 && <PlaceholderPage title={meta.title} description={meta.desc} />}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
