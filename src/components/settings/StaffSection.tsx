import { useState } from 'react';
import { UserPlus, Loader2, ShieldCheck, Shield, UserRound } from 'lucide-react';
import { PERMISSION_MATRIX, type Role, type User } from '@/data/mockData';
import { EmptyState } from '@/components/AsyncState';

export default function StaffSection({
  staff,
  onCreateStaff,
  onToggleStatus,
}: {
  staff: User[];
  onCreateStaff: (payload: { name: string; phone: string; role: Role }) => Promise<void>;
  onToggleStatus: (staffId: string) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('SALE');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function add() {
    if (!name.trim()) return setError('Vui lòng nhập họ tên nhân viên');
    if (!/^[0-9\s]{8,12}$/.test(phone.trim())) return setError('Số điện thoại không hợp lệ');
    setError(null);
    setSaving(true);
    try {
      await onCreateStaff({ name: name.trim(), phone: phone.trim(), role });
      setName('');
      setPhone('');
      setRole('SALE');
      setAdding(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm nhân viên');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(id: string) {
    if (togglingId) return;
    setTogglingId(id);
    try {
      await onToggleStatus(id);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-900 text-sm">Nhân viên &amp; vai trò</h3>
        <button
          onClick={() => setAdding(!adding)}
          className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1.5"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Thêm nhân viên
        </button>
      </div>

      {adding && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Họ tên"
              className="h-9 rounded-lg border border-slate-200 px-3 text-sm bg-white focus:outline-none focus:border-emerald-500"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại"
              className="h-9 rounded-lg border border-slate-200 px-3 text-sm tabular-nums bg-white focus:outline-none focus:border-emerald-500"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="h-9 rounded-lg border border-slate-200 px-2 text-sm bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="SALE">SALE — Thu ngân</option>
              <option value="ADMIN">ADMIN — Quản lý</option>
            </select>
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => { setAdding(false); setError(null); }}
              className="h-8 px-3 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-white"
            >
              Hủy
            </button>
            <button
              onClick={add}
              disabled={saving}
              className="h-8 px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-700 disabled:opacity-60 flex items-center gap-1.5"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Thêm
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto border border-slate-200 rounded-lg mb-5">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
              <th className="px-3 py-2 font-medium">Mã NV</th>
              <th className="px-3 py-2 font-medium">Nhân viên</th>
              <th className="px-3 py-2 font-medium">SĐT</th>
              <th className="px-3 py-2 font-medium">Vai trò</th>
              <th className="px-3 py-2 font-medium">Trạng thái</th>
              <th className="px-3 py-2 font-medium text-right">Bật/tắt</th>
            </tr>
          </thead>
          <tbody>
            {staff.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState title="Chưa có tài khoản nhân viên" />
                </td>
              </tr>
            ) : (
              staff.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2.5 text-slate-500 tabular-nums">{s.id}</td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                        s.role === 'ADMIN' ? 'bg-slate-800 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {s.initials}
                      </span>
                      <span className="text-slate-800 font-medium">{s.name}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-500 tabular-nums">{s.phone}</td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs tabular-nums ${
                      s.role === 'ADMIN'
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {s.role === 'ADMIN' ? <ShieldCheck className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                      {s.role}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${s.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${s.active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {s.active ? 'Đang hoạt động' : 'Đã tạm khóa'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      onClick={() => toggle(s.id)}
                      disabled={togglingId === s.id}
                      className={`relative h-5 w-9 rounded-full transition-colors disabled:opacity-50 ${s.active ? 'bg-emerald-600' : 'bg-slate-300'}`}
                      aria-label={s.active ? 'Tạm khóa' : 'Kích hoạt'}
                    >
                      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${s.active ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
        <UserRound className="h-3.5 w-3.5" />
        Ma trận quyền tóm tắt
      </h4>
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-400 border-b border-slate-200 bg-slate-50">
              <th className="px-3 py-2 font-medium">Quyền hạn</th>
              <th className="px-3 py-2 font-medium text-center w-20">SALE</th>
              <th className="px-3 py-2 font-medium text-center w-20">ADMIN</th>
            </tr>
          </thead>
          <tbody>
            {PERMISSION_MATRIX.map((p) => (
              <tr key={p.label} className="border-b border-slate-100 last:border-0">
                <td className="px-3 py-2 text-slate-700">{p.label}</td>
                <td className="px-3 py-2 text-center">
                  {p.sale ? <Check /> : <span className="text-slate-300">—</span>}
                </td>
                <td className="px-3 py-2 text-center">
                  {p.admin ? <Check /> : <span className="text-slate-300">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Check() {
  return (
    <span className="inline-flex h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 items-center justify-center text-[11px] font-bold">
      ✓
    </span>
  );
}
