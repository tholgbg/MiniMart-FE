import { useRef } from 'react';
import { Store, Percent, Star, Printer, ShieldCheck, Upload, ImageOff, CheckCircle2 } from 'lucide-react';
import { ROUND_LABELS, type StoreSettings, type RoundMode, type PaperSize } from '@/data/mockData';
import { formatVND } from '@/lib/format';

export const SECTIONS = [
  { id: 'store', label: 'Thông tin cửa hàng', icon: Store },
  { id: 'tax', label: 'Thuế & Giá', icon: Percent },
  { id: 'loyalty', label: 'Tích điểm & Hạng thành viên', icon: Star },
  { id: 'devices', label: 'Hóa đơn & Thiết bị', icon: Printer },
  { id: 'staff', label: 'Phân quyền & Tài khoản', icon: ShieldCheck },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

const inputCls =
  'w-full h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-colors';
const labelCls = 'block text-xs font-medium text-slate-500 mb-1';

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${on ? 'bg-emerald-600' : 'bg-slate-300'}`}
      aria-pressed={on}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
      />
    </button>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <h3 className="font-semibold text-slate-900 text-sm mb-4">{title}</h3>
      {children}
    </div>
  );
}

export default function SettingsForm({
  settings,
  set,
  testPrinting,
  onTestPrint,
}: {
  settings: StoreSettings;
  set: <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => void;
  testPrinting: boolean;
  onTestPrint: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function onLogoFile(f: File | undefined) {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => set('logo', String(reader.result));
    reader.readAsDataURL(f);
  }

  return (
    <div className="space-y-4">
      {/* ===== Thông tin cửa hàng ===== */}
      <div id="sec-store" className="scroll-mt-4">
        <Card title="Thông tin cửa hàng">
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {settings.logo ? (
                  <img src={settings.logo} alt="Logo" className="h-full w-full object-contain" />
                ) : (
                  <ImageOff className="h-6 w-6 text-slate-300" />
                )}
              </div>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onLogoFile(e.target.files?.[0])}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="h-9 px-3 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <Upload className="h-4 w-4" />
                  Tải logo lên
                </button>
                <p className="text-[11px] text-slate-400 mt-1">PNG/JPG, khuyên dùng 512×512px</p>
              </div>
              {settings.logo && (
                <button onClick={() => set('logo', null)} className="text-xs text-rose-600 hover:underline">
                  Xóa logo
                </button>
              )}
            </div>

            <Row label="Tên cửa hàng">
              <input className={inputCls} value={settings.name} onChange={(e) => set('name', e.target.value)} />
            </Row>
            <Row label="Địa chỉ">
              <input className={inputCls} value={settings.address} onChange={(e) => set('address', e.target.value)} />
            </Row>
            <div className="grid grid-cols-2 gap-3">
              <Row label="Số điện thoại">
                <input className={`${inputCls} tabular-nums`} value={settings.phone} onChange={(e) => set('phone', e.target.value)} />
              </Row>
              <Row label="MST (mã số thuế)">
                <input className={`${inputCls} tabular-nums`} value={settings.taxId} onChange={(e) => set('taxId', e.target.value)} />
              </Row>
            </div>
            <Row label="Giờ mở cửa">
              <div className="flex items-center gap-2">
                <input type="time" className={`${inputCls} tabular-nums`} value={settings.openTime} onChange={(e) => set('openTime', e.target.value)} />
                <span className="text-slate-400">—</span>
                <input type="time" className={`${inputCls} tabular-nums`} value={settings.closeTime} onChange={(e) => set('closeTime', e.target.value)} />
              </div>
            </Row>
          </div>
        </Card>
      </div>

      {/* ===== Thuế & Giá ===== */}
      <div id="sec-tax" className="scroll-mt-4">
        <Card title="Thuế & Giá">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800">Áp dụng VAT</p>
                <p className="text-[11px] text-slate-400">Thêm thuế GTGT vào hóa đơn khi in</p>
              </div>
              <Toggle on={settings.vatEnabled} onChange={(v) => set('vatEnabled', v)} />
            </div>
            {settings.vatEnabled && (
              <Row label="Thuế suất VAT (%)">
                <input
                  type="number" min={0} max={15}
                  className={`${inputCls} tabular-nums w-32`}
                  value={settings.vatRate}
                  onChange={(e) => set('vatRate', Math.min(15, Math.max(0, Number(e.target.value) || 0)))}
                />
              </Row>
            )}
            <Row label="Làm tròn tiền mặt" hint="Áp dụng khi khuyến khích thu ngân làm tròn hóa đơn tiền mặt">
              <select
                className={inputCls}
                value={settings.rounding}
                onChange={(e) => set('rounding', e.target.value as RoundMode)}
              >
                {(Object.keys(ROUND_LABELS) as RoundMode[]).map((r) => (
                  <option key={r} value={r}>{ROUND_LABELS[r]}</option>
                ))}
              </select>
            </Row>
            <Row
              label={`Chiết khấu tối đa của SALE (${settings.maxDiscountSale}%)`}
              hint="Thu ngân (SALE) chỉ được giảm giá tới mức này; vượt ngưỡng cần ADMIN"
            >
              <input
                type="number" min={0} max={50}
                className={`${inputCls} tabular-nums w-32`}
                value={settings.maxDiscountSale}
                onChange={(e) => set('maxDiscountSale', Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
              />
            </Row>
          </div>
        </Card>
      </div>

      {/* ===== Tích điểm & Hạng ===== */}
      <div id="sec-loyalty" className="scroll-mt-4">
        <Card title="Tích điểm & Hạng thành viên">
          <div className="space-y-3">
            <Row
              label={`Tỷ lệ quy đổi điểm`}
              hint={`Hiện tại: chi tiêu ${formatVND(settings.pointRate)} được 1 điểm`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="number" min={1000} step={1000}
                  className={`${inputCls} tabular-nums w-40`}
                  value={settings.pointRate}
                  onChange={(e) => set('pointRate', Math.max(1000, Number(e.target.value) || 10000))}
                />
                <span className="text-sm text-slate-500">đ = 1 điểm</span>
              </div>
            </Row>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Row label={`Bạc — từ ${formatVND(settings.tierSilver)}`}>
                <input
                  type="number" min={0} step={500000}
                  className={`${inputCls} tabular-nums`}
                  value={settings.tierSilver}
                  onChange={(e) => set('tierSilver', Math.max(0, Number(e.target.value) || 0))}
                />
              </Row>
              <Row label={`Vàng — từ ${formatVND(settings.tierGold)}`}>
                <input
                  type="number" min={0} step={500000}
                  className={`${inputCls} tabular-nums`}
                  value={settings.tierGold}
                  onChange={(e) => set('tierGold', Math.max(0, Number(e.target.value) || 0))}
                />
              </Row>
              <Row label={`Kim cương — từ ${formatVND(settings.tierDiamond)}`}>
                <input
                  type="number" min={0} step={500000}
                  className={`${inputCls} tabular-nums`}
                  value={settings.tierDiamond}
                  onChange={(e) => set('tierDiamond', Math.max(0, Number(e.target.value) || 0))}
                />
              </Row>
            </div>
            <p className="text-[11px] text-slate-400">
              Hạng xác định theo tổng chi tiêu lũy kế của khách hàng.
            </p>
          </div>
        </Card>
      </div>

      {/* ===== Hóa đơn & Thiết bị ===== */}
      <div id="sec-devices" className="scroll-mt-4">
        <Card title="Hóa đơn & Thiết bị">
          <div className="space-y-3">
            <Row label="Tiêu đề hóa đơn (header)">
              <input className={inputCls} value={settings.invoiceHeader} onChange={(e) => set('invoiceHeader', e.target.value)} />
            </Row>
            <Row label="Lời cảm ơn (footer)">
              <input className={inputCls} value={settings.invoiceFooter} onChange={(e) => set('invoiceFooter', e.target.value)} />
            </Row>
            <Row label="Khổ giấy in">
              <div className="flex gap-2">
                {(['K80', 'K58'] as PaperSize[]).map((size) => (
                  <button
                    key={size}
                    onClick={() => set('paperSize', size)}
                    className={`h-9 px-4 rounded-lg border text-sm font-medium tabular-nums transition-colors ${
                      settings.paperSize === size
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </Row>
            <Row label="Máy in hóa đơn">
              <div className="flex gap-2">
                <input className={`${inputCls} flex-1`} value={settings.printerName} onChange={(e) => set('printerName', e.target.value)} />
                <button
                  onClick={onTestPrint}
                  className="h-10 px-4 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 shrink-0"
                >
                  {testPrinting ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Printer className="h-4 w-4" />}
                  {testPrinting ? 'Đã in thử' : 'In thử'}
                </button>
              </div>
            </Row>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800">Máy quét mã vạch</p>
                <p className="text-[11px] text-slate-400">Bật nhập nhanh SKU/mã vạch ở màn hình POS</p>
              </div>
              <Toggle on={settings.scannerEnabled} onChange={(v) => set('scannerEnabled', v)} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
