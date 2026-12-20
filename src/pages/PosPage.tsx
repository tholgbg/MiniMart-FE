import { useState, useMemo, useEffect, useCallback } from 'react';
import { Layers, Save, UserRound, ChevronRight, Loader2 } from 'lucide-react';
import {
  WALKIN_ID,
  WALK_IN_CUSTOMER,
  type Customer,
  type Product,
  type Role,
  type StoreSettings,
  type User,
} from '@/data/mockData';
import {
  createOrder,
  findProductByBarcode,
  getCustomers,
  getProducts,
  getSettings,
} from '@/services/mockApi';
import { formatVND } from '@/lib/format';
import ProductGrid from '@/components/pos/ProductGrid';
import CustomerSelector from '@/components/pos/CustomerSelector';
import LineItems from '@/components/pos/LineItems';
import PaymentSection from '@/components/pos/PaymentSection';
import ReceiptModal, { type ReceiptData } from '@/components/pos/ReceiptModal';
import { emptyLine, type CartLine, type HeldOrder, type PaymentMethod } from '@/components/pos/types';
import { ErrorBanner } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

const MAX_HELD = 3;

function newOrder(index: number): HeldOrder {
  return { label: `Đơn #${index + 1}`, lines: [], customerId: WALKIN_ID };
}

export default function PosPage({
  role = 'SALE',
  currentUser,
}: {
  role?: Role;
  currentUser?: User | null;
}) {
  const { showToast } = useToast();

  // Remote state from mockApi
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Held orders: index 0 is the ACTIVE cart; others are parked
  const [orders, setOrders] = useState<HeldOrder[]>([newOrder(0)]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [orderSeq, setOrderSeq] = useState(1);
  const [customer, setCustomer] = useState<Customer>(WALK_IN_CUSTOMER);
  const [payment, setPayment] = useState<PaymentMethod>('Tiền mặt');
  const [cashReceived, setCashReceived] = useState(0);
  const [pointsInput, setPointsInput] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPosData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [prods, custs, st] = await Promise.all([
        getProducts(),
        getCustomers(),
        getSettings(),
      ]);
      setProducts(prods);
      setCustomers(custs);
      setSettings(st);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải dữ liệu POS');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosData();
  }, [loadPosData]);

  const pointRate = settings?.pointRate || 10000;
  const active = orders[activeIdx] ?? orders[0];
  const lines = active.lines;

  function setLines(next: CartLine[]) {
    setOrders((prev) => prev.map((o, i) => (i === activeIdx ? { ...o, lines: next } : o)));
  }

  function addProduct(p: Product) {
    setPaymentError(null);
    setBarcodeError(null);
    const live = products.find((item) => item.id === p.id) ?? p;
    const existing = lines.find((l) => l.product.id === live.id);
    if (existing && existing.qty >= live.stock) {
      showToast(`"${live.name}" chỉ còn ${live.stock} ${live.unit} trong kho`, 'info');
      return;
    }
    setLines(
      existing
        ? lines.map((l) => (l.product.id === live.id ? { ...l, product: live, qty: l.qty + 1 } : l))
        : [...lines, emptyLine(live)],
    );
  }

  function changeQty(productId: string, delta: number) {
    const live = products.find((item) => item.id === productId);
    setLines(
      lines
        .map((l) => {
          if (l.product.id !== productId) return l;
          const nextQty = l.qty + delta;
          if (delta > 0 && live && nextQty > live.stock) {
            showToast(`"${live.name}" chỉ còn ${live.stock} ${live.unit} trong kho`, 'info');
            return l;
          }
          return { ...l, qty: nextQty };
        })
        .filter((l) => l.qty > 0),
    );
  }

  function patchLine(productId: string, patch: Partial<Pick<CartLine, 'discount' | 'note'>>) {
    setLines(lines.map((l) => (l.product.id === productId ? { ...l, ...patch } : l)));
  }

  // Totals
  const subtotal = lines.reduce((s, l) => s + l.product.sellPrice * l.qty, 0);
  const discountTotal = lines.reduce((s, l) => s + l.discount, 0);
  const afterLineDiscounts = Math.max(0, subtotal - discountTotal);
  const maxPoints = Math.floor(afterLineDiscounts / pointRate);
  const pointsUsedCount = Math.min(Math.max(0, Number(pointsInput) || 0), maxPoints, customer.points);
  const pointsUsedAmount = pointsUsedCount * pointRate;
  const total = Math.max(0, afterLineDiscounts - pointsUsedAmount);
  const change = Math.max(0, cashReceived - total);

  // Held-order tabs
  const canAddOrder = orders.length < MAX_HELD;

  function switchOrder(idx: number) {
    setActiveIdx(idx);
    setPaymentError(null);
    const targetId = orders[idx].customerId;
    const matched =
      targetId === WALKIN_ID
        ? WALK_IN_CUSTOMER
        : customers.find((c) => c.id === targetId) ?? WALK_IN_CUSTOMER;
    setCustomer(matched);
    setPointsInput('');
  }

  function holdAndNew() {
    if (!canAddOrder) return;
    const seq = orderSeq;
    setOrders((prev) => {
      const next = [...prev];
      next[activeIdx] = { ...next[activeIdx], customerId: customer.id };
      return [...next, newOrder(seq)];
    });
    setOrderSeq(seq + 1);
    setActiveIdx(orders.length);
    setCustomer(WALK_IN_CUSTOMER);
    setCashReceived(0);
    setPointsInput('');
  }

  function removeOrder(idx: number) {
    if (orders.length === 1) {
      setOrders([newOrder(0)]);
      setOrderSeq(1);
      setActiveIdx(0);
    } else {
      setOrders((prev) => prev.filter((_, i) => i !== idx));
      setActiveIdx((a) => (a >= idx && a > 0 ? a - 1 : a === idx ? 0 : a));
    }
    setCashReceived(0);
    setPointsInput('');
  }

  function clearActiveCart() {
    setOrders((prev) => {
      const next = prev.filter((_, i) => i !== activeIdx);
      return next.length > 0 ? next : [newOrder(0)];
    });
    setActiveIdx((a) => (a > 0 ? a - 1 : 0));
    setCustomer(WALK_IN_CUSTOMER);
    setCashReceived(0);
    setPointsInput('');
    setPaymentError(null);
  }

  async function saveDraft() {
    if (lines.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const created = await createOrder({
        customerId: customer.id,
        channel: 'POS',
        items: lines.map((l) => ({
          productId: l.product.id,
          name: l.product.name,
          qty: l.qty,
          price: l.product.sellPrice,
          discount: l.discount,
          note: l.note,
        })),
        discount: discountTotal,
        pointsUsedCount: 0,
        payment,
        status: 'Chờ thanh toán',
        actorRole: role,
      });
      showToast(`Đã lưu tạm đơn ${created.id} — xem trong Quản lý đơn hàng`, 'info');
      clearActiveCart();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu tạm đơn', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function checkout() {
    if (lines.length === 0 || submitting) return;
    if (payment === 'Tiền mặt' && cashReceived < total) {
      setPaymentError('Chưa đủ tiền mặt khách đưa — kiểm tra lại trước khi thanh toán');
      return;
    }
    setPaymentError(null);
    setSubmitting(true);
    try {
      const created = await createOrder({
        customerId: customer.id,
        channel: 'POS',
        items: lines.map((l) => ({
          productId: l.product.id,
          name: l.product.name,
          qty: l.qty,
          price: l.product.sellPrice,
          discount: l.discount,
          note: l.note,
        })),
        discount: discountTotal,
        pointsUsedCount,
        payment,
        cashReceived: payment === 'Tiền mặt' ? cashReceived : undefined,
        status: 'Hoàn tất',
        actorRole: role,
      });

      setReceipt({
        orderId: created.id,
        lines,
        customer,
        subtotal: created.subtotal,
        discountTotal: created.discount,
        pointsUsed: created.pointsUsed,
        pointsEarned: created.pointsEarned,
        total: created.total,
        method: created.payment,
        cashReceived,
        change: Math.max(0, cashReceived - created.total),
        cashier: created.staffName,
        time: `${created.time} · ${created.date}`,
        settings,
      });

      showToast(
        created.pointsEarned > 0
          ? `Thanh toán ${created.id} thành công (+${created.pointsEarned} điểm cho ${customer.name})`
          : `Thanh toán đơn ${created.id} thành công — đã trừ tồn kho`,
      );

      // Refresh live products & customers
      const [prods, custs] = await Promise.all([getProducts(), getCustomers()]);
      setProducts(prods);
      setCustomers(custs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Thanh toán thất bại';
      setPaymentError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function finishOrder() {
    clearActiveCart();
    setReceipt(null);
  }

  const orderTabs = useMemo(
    () =>
      orders.map((o) => ({
        ...o,
        count: o.lines.reduce((s, l) => s + l.qty, 0),
        amount: o.lines.reduce((s, l) => s + l.product.sellPrice * l.qty - l.discount, 0),
      })),
    [orders],
  );

  return (
    <div className="space-y-3 h-full min-h-0 flex flex-col">
      {loadError && <ErrorBanner message={loadError} onRetry={loadPosData} />}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(340px,1fr)] gap-4 flex-1 min-h-0">
        {/* LEFT: product workspace */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 min-h-0 overflow-hidden">
          <ProductGrid
            products={products}
            loading={loading}
            onAdd={addProduct}
            onBarcodeSubmit={findProductByBarcode}
            barcodeError={barcodeError}
            onBarcodeError={setBarcodeError}
          />
        </div>

        {/* RIGHT: cart panel */}
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 sticky top-0 max-h-[calc(100vh-6.5rem)] self-start w-full">
          {/* Order tabs */}
          <div className="flex items-center gap-1.5 px-3 pt-3 pb-2 border-b border-slate-200 overflow-x-auto shrink-0">
            <Layers className="h-4 w-4 text-slate-400 shrink-0" />
            {orderTabs.map((o, i) => (
              <button
                key={`${o.label}-${i}`}
                onClick={() => switchOrder(i)}
                className={`group shrink-0 h-8 pl-3 ${i === activeIdx ? 'pr-1.5' : 'pr-3'} rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  i === activeIdx
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                {o.label}
                {o.count > 0 && (
                  <span className={`tabular-nums ${i === activeIdx ? 'text-emerald-600' : 'text-slate-400'}`}>
                    ({o.count})
                  </span>
                )}
                {i === activeIdx && orders.length > 1 && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); removeOrder(i); }}
                    onKeyDown={(e) => e.key === 'Enter' && removeOrder(i)}
                    className="h-5 w-5 rounded-full bg-slate-200 text-slate-500 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center text-[11px]"
                    aria-label={`Đóng ${o.label}`}
                  >
                    ×
                  </span>
                )}
              </button>
            ))}
            {canAddOrder && (
              <button
                onClick={holdAndNew}
                className="shrink-0 h-8 px-2.5 rounded-lg border border-dashed border-slate-300 text-xs font-medium text-slate-500 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
              >
                + Đơn mới
              </button>
            )}
          </div>

          {/* Customer */}
          <div className="px-3 pt-3 shrink-0">
            <CustomerSelector
              customers={customers}
              loading={loading}
              customer={customer}
              onChange={(c) => {
                setCustomer(c);
                setOrders((prev) => prev.map((o, i) => (i === activeIdx ? { ...o, customerId: c.id } : o)));
                if (c.id !== customer.id) setPointsInput('');
              }}
            />
          </div>

          {/* Lines */}
          <div className="px-3 pt-3 flex-1 min-h-0 flex flex-col">
            <LineItems lines={lines} onQty={changeQty} onRemove={(id) => changeQty(id, -999)} onPatch={patchLine} />
          </div>

          {/* Summary + payment */}
          <div className="border-t border-slate-200 p-3 space-y-2.5 shrink-0">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Giảm giá / Voucher</span>
                <span className="tabular-nums text-rose-500">
                  {discountTotal > 0 ? `-${formatVND(discountTotal)}` : formatVND(0)}
                </span>
              </div>
              {customer.points > 0 && (
                <div className="flex justify-between items-center text-slate-500">
                  <span>
                    Điểm sử dụng{' '}
                    <span className="text-[11px] text-amber-600 tabular-nums">
                      (có {customer.points.toLocaleString('vi-VN')})
                    </span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={maxPoints}
                    value={pointsInput}
                    onChange={(e) => setPointsInput(e.target.value)}
                    placeholder="0"
                    className="w-16 h-7 px-2 rounded-md border border-slate-200 text-xs tabular-nums text-right focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}
              <div className="flex justify-between items-baseline pt-1">
                <span className="font-semibold text-slate-900">Tổng thanh toán</span>
                <span className="text-2xl font-bold text-emerald-700 tabular-nums">{formatVND(total)}</span>
              </div>
            </div>

            <PaymentSection
              method={payment}
              onMethod={setPayment}
              total={total}
              cashReceived={cashReceived}
              onCashReceived={setCashReceived}
              error={paymentError}
            />

            <div className="grid grid-cols-[1fr_auto] gap-2">
              <button
                onClick={checkout}
                disabled={lines.length === 0 || submitting}
                className="h-11 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    Thanh toán &amp; In hóa đơn
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <button
                onClick={saveDraft}
                disabled={lines.length === 0 || submitting}
                title="Lưu tạm đơn"
                className="h-11 px-3 rounded-lg border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 disabled:opacity-40 transition-colors flex items-center gap-1.5"
              >
                <Save className="h-4 w-4" />
                <span className="text-sm">Lưu tạm</span>
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <UserRound className="h-3.5 w-3.5" />
              Thu ngân: {currentUser?.name ?? 'Nhân viên'} · Tối đa {MAX_HELD} đơn chờ
              {settings ? ` · 1 điểm = ${formatVND(settings.pointRate)}` : ''}
            </p>
          </div>
        </div>
      </div>

      {receipt && <ReceiptModal data={receipt} onClose={finishOrder} />}
    </div>
  );
}
