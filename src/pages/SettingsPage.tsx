import { useRef, useState, useEffect, useCallback } from 'react';
import { Save, RotateCcw, Loader2, DatabaseBackup } from 'lucide-react';
import type { Role, StoreSettings, User } from '@/data/mockData';
import {
  createStaff,
  getSettings,
  getStaffList,
  resetMockApi,
  toggleStaffStatus,
  updateSettings,
} from '@/services/mockApi';
import SettingsForm, { SECTIONS, type SectionId } from '@/components/settings/SettingsForm';
import StaffSection from '@/components/settings/StaffSection';
import { ErrorBanner, InlineSpinner } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

export default function SettingsPage({
  onSettingsUpdated,
  onDataReset,
}: {
  onSettingsUpdated?: (settings: StoreSettings) => void;
  onDataReset?: () => Promise<void> | void;
}) {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [baseline, setBaseline] = useState<string>('');
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [testPrinting, setTestPrinting] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('store');
  const contentRef = useRef<HTMLDivElement>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [st, users] = await Promise.all([getSettings(), getStaffList()]);
      setSettings(st);
      setBaseline(JSON.stringify(st));
      setStaff(users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải cấu hình cửa hàng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function jumpTo(id: SectionId) {
    setActiveSection(id);
    const el = contentRef.current?.querySelector(`#sec-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const dirty = settings !== null && JSON.stringify(settings) !== baseline;

  function set<K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!settings || saving) return;
    setSaving(true);
    try {
      const updated = await updateSettings(settings);
      setSettings(updated);
      setBaseline(JSON.stringify(updated));
      onSettingsUpdated?.(updated);
      showToast('Đã lưu thiết lập cửa hàng');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu thiết lập thất bại', 'error');
    } finally {
      setSaving(false);
    }
  }

  function discardChanges() {
    if (!baseline) return;
    setSettings(JSON.parse(baseline) as StoreSettings);
    showToast('Đã hoàn tác thay đổi chưa lưu', 'info');
  }

  async function handleCreateStaff(payload: { name: string; phone: string; role: Role }) {
    const created = await createStaff(payload);
    setStaff((prev) => [...prev, created]);
    showToast(`Đã thêm nhân viên ${created.name} (${created.id})`);
  }

  async function handleToggleStaff(staffId: string) {
    try {
      const updated = await toggleStaffStatus(staffId);
      setStaff((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(
        updated.active
          ? `Đã kích hoạt tài khoản ${updated.name}`
          : `Đã tạm khóa tài khoản ${updated.name}`,
        'info',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái', 'error');
    }
  }

  async function handleResetMockData() {
    setResetting(true);
    try {
      resetMockApi();
      setConfirmReset(false);
      await onDataReset?.();
      await loadAll();
      showToast('Đã khôi phục toàn bộ dữ liệu mẫu (Mock Data) về mặc định', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset dữ liệu thất bại', 'error');
    } finally {
      setResetting(false);
    }
  }

  function testPrint() {
    setTestPrinting(true);
    showToast('Đang gửi lệnh in thử...', 'info');
    window.setTimeout(() => setTestPrinting(false), 2000);
  }

  if (loading && !settings) {
    return <InlineSpinner label="Đang tải thiết lập cửa hàng..." />;
  }

  if (error && !settings) {
    return <ErrorBanner message={error} onRetry={loadAll} />;
  }

  if (!settings) return null;

  return (
    <div className="max-w-4xl flex gap-6 items-start">
      {/* Vertical nav */}
      <nav className="hidden lg:block w-56 shrink-0 sticky top-20 space-y-1">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => jumpTo(id)}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              activeSection === id
                ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                : 'text-slate-600 hover:bg-white border border-transparent'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${activeSection === id ? 'text-emerald-700' : 'text-slate-400'}`} />
            <span className="truncate">{label}</span>
          </button>
        ))}

        {/* Reset Mock Data shortcut */}
        <div className="pt-4 mt-4 border-t border-slate-200">
          <button
            onClick={() => setConfirmReset(true)}
            disabled={resetting}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:border-rose-300 hover:text-rose-600 hover:bg-rose-50/60 flex items-center gap-2 transition-colors"
          >
            <DatabaseBackup className="h-3.5 w-3.5 shrink-0" />
            Reset Mock Data
          </button>
        </div>
      </nav>

      {/* Content */}
      <div ref={contentRef} className="flex-1 min-w-0 space-y-4 pb-24">
        <div className="lg:hidden flex gap-1 overflow-x-auto pb-1">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => jumpTo(id)}
              className={`shrink-0 h-8 px-3 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                activeSection === id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-slate-400" />
              {label}
            </button>
          ))}
        </div>

        <SettingsForm settings={settings} set={set} testPrinting={testPrinting} onTestPrint={testPrint} />
        <div id="sec-staff" className="scroll-mt-4">
          <StaffSection
            staff={staff}
            onCreateStaff={handleCreateStaff}
            onToggleStatus={handleToggleStaff}
          />
        </div>

        {/* Dev / Demo data reset box */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900 text-sm">Dữ liệu mô phỏng (Mock Data)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dữ liệu hiện được lưu trong bộ nhớ tạm và <code className="text-[11px] bg-slate-100 px-1 rounded">localStorage</code>. Reset sẽ đưa sản phẩm, đơn hàng, khách hàng, tồn kho và cấu hình về mặc định ban đầu.
            </p>
          </div>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="h-9 px-3.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 flex items-center gap-1.5 shrink-0"
            >
              <DatabaseBackup className="h-4 w-4" />
              Reset Mock Data
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setConfirmReset(false)}
                disabled={resetting}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleResetMockData}
                disabled={resetting}
                className="h-9 px-3.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-60 flex items-center gap-1.5"
              >
                {resetting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Xác nhận Reset
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Unsaved-changes bar */}
      {dirty && (
        <div className="fixed bottom-0 left-0 right-0 z-40">
          <div className="mx-auto max-w-3xl mb-4 flex items-center gap-3 rounded-xl bg-slate-900 text-white pl-4 pr-2 py-2 shadow-lg">
            <p className="text-sm flex-1">
              Bạn có thay đổi chưa lưu
              <span className="text-slate-400"> — nhớ lưu trước khi rời trang</span>
            </p>
            <button
              onClick={discardChanges}
              disabled={saving}
              className="h-9 px-3 rounded-lg text-sm text-slate-300 hover:bg-white/10 flex items-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              Hoàn tác
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-sm font-semibold flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Lưu thay đổi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
