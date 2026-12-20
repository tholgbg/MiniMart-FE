import { useState } from 'react';
import { Banknote, QrCode, CreditCard, Wallet, Coins } from 'lucide-react';
import { CASH_DENOMINATIONS, PAYMENT_METHODS } from '@/data/mockData';
import type { PaymentMethod } from './types';
import { formatVND } from '@/lib/format';

const METHOD_ICONS: Record<PaymentMethod, typeof Banknote> = {
  'Tiền mặt': Banknote,
  'Chuyển khoản/QR': QrCode,
  'Thẻ': CreditCard,
  'Ví điện tử': Wallet,
};

const METHODS = PAYMENT_METHODS.map((id) => ({ id, icon: METHOD_ICONS[id] }));

export default function PaymentSection({
  method,
  onMethod,
  total,
  cashReceived,
  onCashReceived,
  error,
}: {
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  total: number;
  cashReceived: number;
  onCashReceived: (v: number) => void;
  error: string | null;
}) {
  const isCash = method === 'Tiền mặt';
  const [cashInput, setCashInput] = useState('');

  function addDenomination(v: number) {
    onCashReceived(cashReceived + v);
    setCashInput('');
  }

  const change = Math.max(0, cashReceived - total);
  const shortfall = cashReceived > 0 && cashReceived < total ? total - cashReceived : 0;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 gap-1.5">
        {METHODS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onMethod(id)}
            className={`flex flex-col items-center gap-1 py-2 rounded-lg border text-[11px] leading-tight transition-colors ${
              method === id
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold'
                : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {id}
          </button>
        ))}
      </div>

      {isCash && (
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {CASH_DENOMINATIONS.map((v) => (
              <button
                key={v}
                onClick={() => addDenomination(v)}
                className="h-8 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 tabular-nums hover:border-emerald-500 hover:text-emerald-700 transition-colors"
              >
                {v / 1000}k
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              inputMode="numeric"
              value={cashInput}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setCashInput(digits);
                onCashReceived(Number(digits || 0));
              }}
              placeholder="Khách đưa..."
              className="flex-1 h-8 px-2 rounded-md border border-slate-200 text-sm tabular-nums text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
            {cashReceived > 0 && (
              <button
                onClick={() => { onCashReceived(0); setCashInput(''); }}
                className="text-xs text-slate-400 hover:text-rose-500 shrink-0"
              >
                Xóa
              </button>
            )}
          </div>

          {cashReceived > 0 && !shortfall && (
            <div className="flex items-center justify-between rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1.5">
              <span className="text-xs font-medium text-emerald-800">Tiền thối lại</span>
              <span className="text-base font-bold text-emerald-700 tabular-nums">{formatVND(change)}</span>
            </div>
          )}
          {shortfall > 0 && (
            <p className="text-xs text-rose-600 tabular-nums">Còn thiếu {formatVND(shortfall)}</p>
          )}
        </div>
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
