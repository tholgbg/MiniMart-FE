import {
  Banknote, QrCode, CreditCard, Wallet, BookOpenCheck, Plus, Trash2, AlertTriangle, Sparkles,
} from 'lucide-react';
import { CASH_DENOMINATIONS, PAYMENT_METHODS, WALKIN_ID, type Customer } from '@/data/mockData';
import type { PaymentLine, PaymentMethod } from './types';
import { formatVND } from '@/lib/format';

const METHOD_ICONS: Record<PaymentMethod, typeof Banknote> = {
  'Tiền mặt': Banknote,
  'Chuyển khoản/QR': QrCode,
  'Thẻ': CreditCard,
  'Ví điện tử': Wallet,
  'Ghi nợ': BookOpenCheck,
};

const METHODS = PAYMENT_METHODS.map((id) => ({ id, icon: METHOD_ICONS[id] }));

const SHORT_LABELS: Record<PaymentMethod, string> = {
  'Tiền mặt': 'Tiền mặt',
  'Chuyển khoản/QR': 'VietQR',
  'Thẻ': 'Thẻ',
  'Ví điện tử': 'Ví ĐT',
  'Ghi nợ': 'Ghi nợ',
};

let payLineSeq = 1;
export function createPaymentLine(method: PaymentMethod = 'Tiền mặt', amount = 0): PaymentLine {
  return {
    id: `pay-${Date.now()}-${payLineSeq++}`,
    method,
    amount,
    transaction_ref: '',
  };
}

function makeMockQrRef(): string {
  const num = String(Math.floor(100000 + Math.random() * 899999));
  return `VQR2012${num}`;
}

export default function PaymentSection({
  lines,
  onChangeLines,
  total,
  customer,
  error,
}: {
  lines: PaymentLine[];
  onChangeLines: (next: PaymentLine[]) => void;
  total: number;
  customer: Customer;
  error: string | null;
}) {
  const isSplit = lines.length > 1;
  const allocated = lines.reduce((s, l) => s + Math.max(0, Math.round(l.amount || 0)), 0);
  const shortfall = Math.max(0, total - allocated);
  const change = Math.max(0, allocated - total);

  const creditUsed = lines
    .filter((l) => l.method === 'Ghi nợ')
    .reduce((s, l) => s + Math.max(0, Math.round(l.amount || 0)), 0);
  const isWalkIn = customer.id === WALKIN_ID;
  const creditRemaining = Math.max(0, customer.credit_limit - customer.debt);
  const creditExceeded = creditUsed > 0 && (isWalkIn || customer.debt + creditUsed > customer.credit_limit);

  function updateLine(id: string, patch: Partial<PaymentLine>) {
    onChangeLines(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function removeLine(id: string) {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((l) => l.id !== id));
  }

  function addSplitLine() {
    const usedMethods = new Set(lines.map((l) => l.method));
    const nextMethod: PaymentMethod = !usedMethods.has('Chuyển khoản/QR')
      ? 'Chuyển khoản/QR'
      : !usedMethods.has('Ghi nợ') && !isWalkIn
        ? 'Ghi nợ'
        : 'Tiền mặt';
    onChangeLines([...lines, createPaymentLine(nextMethod, shortfall)]);
  }

  function selectSingleMethod(method: PaymentMethod) {
    onChangeLines([
      {
        ...lines[0],
        method,
        amount: method === 'Tiền mặt' ? lines[0]?.amount ?? total : total,
      },
    ]);
  }

  function fillRemaining(id: string) {
    const otherSum = lines
      .filter((l) => l.id !== id)
      .reduce((s, l) => s + Math.max(0, Math.round(l.amount || 0)), 0);
    updateLine(id, { amount: Math.max(0, total - otherSum) });
  }

  const single = !isSplit ? lines[0] : null;

  return (
    <div className="space-y-2">
      {/* Mode bar */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Thanh toán {isSplit ? `(${lines.length} dòng · kết hợp)` : ''}
        </span>
        <button
          type="button"
          onClick={addSplitLine}
          className="h-6 px-2 rounded-md border border-dashed border-emerald-400 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-1 transition-colors"
        >
          <Plus className="h-3 w-3" />
          Kết hợp / Thêm dòng
        </button>
      </div>

      {/* Quick single-method buttons when not split */}
      {!isSplit && single && (
        <div className="grid grid-cols-5 gap-1">
          {METHODS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => selectSingleMethod(id)}
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg border text-[10px] leading-tight transition-colors ${
                single.method === id
                  ? id === 'Ghi nợ'
                    ? 'border-rose-400 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate w-full text-center">{SHORT_LABELS[id]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Payment rows */}
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
        {lines.map((line) => {
          const isCash = line.method === 'Tiền mặt';
          const isQr = line.method === 'Chuyển khoản/QR';
          const isDebt = line.method === 'Ghi nợ';

          return (
            <div
              key={line.id}
              className={`rounded-lg border p-2 space-y-1.5 ${
                isDebt
                  ? 'border-rose-200 bg-rose-50/40'
                  : isQr
                    ? 'border-sky-200 bg-sky-50/40'
                    : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {isSplit && (
                  <select
                    value={line.method}
                    onChange={(e) => updateLine(line.id, { method: e.target.value as PaymentMethod })}
                    className="h-8 rounded-md border border-slate-200 bg-white px-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-emerald-500 shrink-0"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{SHORT_LABELS[m]}</option>
                    ))}
                  </select>
                )}

                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={line.amount || ''}
                  onChange={(e) => updateLine(line.id, { amount: Math.max(0, Number(e.target.value) || 0) })}
                  placeholder={isCash ? 'Khách đưa...' : 'Số tiền...'}
                  className="flex-1 min-w-0 h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-semibold tabular-nums text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />

                {shortfall > 0 && (
                  <button
                    type="button"
                    onClick={() => fillRemaining(line.id)}
                    className="h-8 px-2 rounded-md border border-emerald-200 bg-white text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50 shrink-0"
                    title="Điền số tiền còn thiếu"
                  >
                    Đủ tiền
                  </button>
                )}

                {isSplit && (
                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                    aria-label="Xóa dòng thanh toán"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Cash quick denominations */}
              {isCash && (
                <div className="grid grid-cols-4 gap-1">
                  {CASH_DENOMINATIONS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => updateLine(line.id, { amount: (line.amount || 0) + v })}
                      className="h-6 rounded border border-slate-200 bg-white text-[11px] font-medium text-slate-700 tabular-nums hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                    >
                      +{v / 1000}k
                    </button>
                  ))}
                </div>
              )}

              {/* VietQR transaction_ref */}
              {isQr && (
                <div className="flex items-center gap-1.5">
                  <QrCode className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <input
                    type="text"
                    value={line.transaction_ref}
                    onChange={(e) => updateLine(line.id, { transaction_ref: e.target.value })}
                    placeholder="Mã GD VietQR (transaction_ref) *"
                    className="flex-1 min-w-0 h-7 px-2 rounded-md border border-sky-200 bg-white text-[11px] font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => updateLine(line.id, { transaction_ref: makeMockQrRef() })}
                    title="Tạo mã giao dịch VietQR mẫu"
                    className="h-7 px-2 rounded-md border border-sky-200 bg-white text-[10px] font-semibold text-sky-700 hover:bg-sky-50 flex items-center gap-1 shrink-0"
                  >
                    <Sparkles className="h-3 w-3" />
                    Mã mẫu
                  </button>
                </div>
              )}

              {/* Optional transaction_ref for Card / E-Wallet */}
              {(line.method === 'Thẻ' || line.method === 'Ví điện tử') && (
                <input
                  type="text"
                  value={line.transaction_ref}
                  onChange={(e) => updateLine(line.id, { transaction_ref: e.target.value })}
                  placeholder={`Mã tham chiếu ${line.method} (tùy chọn)`}
                  className="w-full h-7 px-2 rounded-md border border-slate-200 bg-white text-[11px] font-mono text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              )}

              {/* Customer credit_limit check for Ghi nợ */}
              {isDebt && (
                <div className={`rounded-md px-2 py-1.5 text-[11px] flex items-start gap-1.5 ${
                  creditExceeded ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-white border border-rose-200/70 text-slate-600'
                }`}>
                  {creditExceeded && <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" />}
                  <div className="min-w-0 flex-1 tabular-nums">
                    {isWalkIn ? (
                      <p className="font-semibold text-rose-700">
                        Khách lẻ không được ghi nợ — vui lòng chọn khách quen ở trên.
                      </p>
                    ) : (
                      <>
                        <p>
                          Nợ hiện tại: <strong className="text-slate-800">{formatVND(customer.debt)}</strong> / hạn mức{' '}
                          <strong className="text-slate-800">{formatVND(customer.credit_limit)}</strong>
                        </p>
                        <p className={creditExceeded ? 'font-semibold text-rose-700' : 'text-emerald-700 font-medium'}>
                          {creditExceeded
                            ? `Vượt hạn mức! Chỉ còn khả dụng ${formatVND(creditRemaining)}`
                            : `Còn khả dụng sau đơn: ${formatVND(Math.max(0, creditRemaining - creditUsed))}`}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Allocation summary */}
      {total > 0 && (
        <div className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 flex items-center justify-between text-xs tabular-nums">
          <span className="text-slate-500">
            Đã nhập: <strong className="text-slate-800">{formatVND(allocated)}</strong>
          </span>
          {shortfall > 0 ? (
            <span className="font-semibold text-rose-600">Còn thiếu {formatVND(shortfall)}</span>
          ) : change > 0 ? (
            <span className="font-bold text-emerald-700">Thối lại {formatVND(change)}</span>
          ) : (
            <span className="font-semibold text-emerald-700">Đã đủ tiền ✓</span>
          )}
        </div>
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
