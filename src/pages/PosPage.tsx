import { useState, useMemo, useEffect, useCallback } from 'react';
import { Layers, Save, UserRound, ChevronRight, Loader2 } from 'lucide-react';
import {
  WALKIN_ID,
  WALK_IN_CUSTOMER,
  type Customer,
  type Product,
  type ProductBarcode,
  type ProductBatch,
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
  type BarcodeLookupResult,
} from '@/services/mockApi';
import { formatQty, formatVND } from '@/lib/format';
import ProductGrid from '@/components/pos/ProductGrid';
import CustomerSelector from '@/components/pos/CustomerSelector';
import LineItems from '@/components/pos/LineItems';
import PaymentSection, { createPaymentLine } from '@/components/pos/PaymentSection';
import ReceiptModal, { type ReceiptData } from '@/components/pos/ReceiptModal';
import {
  emptyLine,
  getEffectiveUnitPrice,
  getLineBaseQty,
  getLineTotal,
  getPackPrice,
  makeLineKey,
  type CartLine,
  type HeldOrder,
  type PaymentLine,
} from '@/components/pos/types';
import { ErrorBanner } from '@/components/AsyncState';
import { useToast } from '@/components/Toast';

const MAX_HELD = 3;

function newOrder(index: number): HeldOrder {
  return { label: `Đơn #${index + 1}`, lines: [], customerId: WALKIN_ID };
}

function roundQty(v: number): number {
  return Math.round(v * 1000) / 1000;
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
  const [paymentLines, setPaymentLines] = useState<PaymentLine[]>([createPaymentLine('Tiền mặt', 0)]);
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

  function addProduct(
    p: Product,
    options?: { matchedBarcode?: BarcodeLookupResult['matchedBarcode']; batch?: ProductBatch | null },
  ) {
    setPaymentError(null);
    setBarcodeError(null);
    const live = products.find((item) => item.id === p.id) ?? p;
    const barcodeObj = options?.matchedBarcode ?? null;
    const batch = options?.batch ?? null;

    const unitName = barcodeObj?.unit_name ?? live.unit;
    const factor = barcodeObj?.conversion_factor ?? 1;
    const key = makeLineKey(live.id, unitName, batch?.id);
    const existing = lines.find((l) => l.lineKey === key);

    const otherBaseQty = lines
      .filter((l) => l.product.id === live.id)
      .reduce((s, l) => s + getLineBaseQty(l), 0);

    if (otherBaseQty + factor > live.stock + 1e-6) {
      showToast(
        `"${live.name}" chỉ còn ${formatQty(live.stock)} ${live.unit} (không đủ thêm ${unitName} ×${factor})`,
        'info',
      );
      return;
    }

    if (batch && existing && getLineBaseQty({ qty: existing.qty + 1, conversion_factor: factor }) > batch.qty_on_hand + 1e-6) {
      showToast(`Lô ${batch.batch_code} chỉ còn ${formatQty(batch.qty_on_hand)} ${live.unit}`, 'info');
      return;
    }

    setLines(
      existing
        ? lines.map((l) =>
            l.lineKey === key
              ? { ...l, product: live, qty: roundQty(l.qty + 1) }
              : l,
          )
        : [...lines, emptyLine(live, barcodeObj, batch)],
    );

    if (batch?.discount_percent_override) {
      showToast(
        `Đã chọn lô cận date ${batch.batch_code} — giảm ${batch.discount_percent_override}%`,
        'info',
      );
    }
  }

  function changeQty(lineKey: string, delta: number) {
    const line = lines.find((l) => l.lineKey === lineKey);
    if (!line) return;
    const nextQty = roundQty(line.qty + delta);
    if (nextQty <= 0) {
      setLines(lines.filter((l) => l.lineKey !== lineKey));
      return;
    }
    setLineQtyExact(lineKey, nextQty);
  }

  function setLineQtyExact(lineKey: string, nextQty: number) {
    const target = lines.find((l) => l.lineKey === lineKey);
    if (!target) return;
    const live = products.find((item) => item.id === target.product.id) ?? target.product;
    const otherBaseQty = lines
      .filter((l) => l.product.id === live.id && l.lineKey !== lineKey)
      .reduce((s, l) => s + getLineBaseQty(l), 0);
    const nextBaseQty = roundQty(nextQty * target.conversion_factor);

    if (otherBaseQty + nextBaseQty > live.stock + 1e-6) {
      const maxAllowed = roundQty((live.stock - otherBaseQty) / target.conversion_factor);
      showToast(`"${live.name}" chỉ còn tối đa ${formatQty(Math.max(0, maxAllowed))} ${target.unit_name}`, 'info');
      return;
    }

    if (target.batch_id) {
      const batch = (live.batches ?? []).find((b) => b.id === target.batch_id);
      if (batch && nextBaseQty > batch.qty_on_hand + 1e-6) {
        const maxForBatch = roundQty(batch.qty_on_hand / target.conversion_factor);
        showToast(`Lô ${batch.batch_code} chỉ còn ${formatQty(Math.max(0, maxForBatch))} ${target.unit_name}`, 'info');
        return;
      }
    }

    setLines(lines.map((l) => (l.lineKey === lineKey ? { ...l, qty: roundQty(nextQty) } : l)));
  }

  function removeLine(lineKey: string) {
    setLines(lines.filter((l) => l.lineKey !== lineKey));
  }

  function patchLine(
    lineKey: string,
    patch: Partial<Pick<CartLine, 'discount' | 'discount_percent_override' | 'note'>>,
  ) {
    setLines(lines.map((l) => (l.lineKey === lineKey ? { ...l, ...patch } : l)));
  }

  function changeLineUnit(lineKey: string, barcodeObj: ProductBarcode) {
    const target = lines.find((l) => l.lineKey === lineKey);
    if (!target) return;
    const nextKey = makeLineKey(target.product.id, barcodeObj.unit_name, target.batch_id);
    if (nextKey === lineKey) return;
    const live = products.find((p) => p.id === target.product.id) ?? target.product;
    const unit_price = getPackPrice(live, barcodeObj);

    const nextBaseQty = roundQty(target.qty * barcodeObj.conversion_factor);
    const otherBaseQty = lines
      .filter((l) => l.product.id === live.id && l.lineKey !== lineKey)
      .reduce((s, l) => s + getLineBaseQty(l), 0);
    if (otherBaseQty + nextBaseQty > live.stock + 1e-6) {
      showToast(
        `"${live.name}" không đủ tồn để đổi sang ${barcodeObj.unit_name} (còn ${formatQty(live.stock)} ${live.unit})`,
        'info',
      );
      return;
    }

    const dup = lines.find((l) => l.lineKey === nextKey);
    if (dup) {
      setLines(
        lines
          .filter((l) => l.lineKey !== lineKey)
          .map((l) => (l.lineKey === nextKey ? { ...l, qty: roundQty(l.qty + target.qty) } : l)),
      );
      return;
    }

    setLines(
      lines.map((l) =>
        l.lineKey === lineKey
          ? {
              ...l,
              lineKey: nextKey,
              unit_name: barcodeObj.unit_name,
              conversion_factor: barcodeObj.conversion_factor,
              unit_price,
              barcode_used: barcodeObj.barcode,
            }
          : l,
      ),
    );
  }

  function changeLineBatch(lineKey: string, batch: ProductBatch | null) {
    const target = lines.find((l) => l.lineKey === lineKey);
    if (!target) return;
    const nextKey = makeLineKey(target.product.id, target.unit_name, batch?.id);
    if (nextKey === lineKey) return;

    const dup = lines.find((l) => l.lineKey === nextKey);
    if (dup) {
      setLines(
        lines
          .filter((l) => l.lineKey !== lineKey)
          .map((l) => (l.lineKey === nextKey ? { ...l, qty: roundQty(l.qty + target.qty) } : l)),
      );
      return;
    }

    setLines(
      lines.map((l) =>
        l.lineKey === lineKey
          ? {
              ...l,
              lineKey: nextKey,
              batch_id: batch?.id,
              batch_code: batch?.batch_code,
              batch_expiry: batch?.expiry_date,
              discount_percent_override: batch?.discount_percent_override ?? 0,
            }
          : l,
      ),
    );
  }

  // Totals (taking batch discount_percent_override & line discount into account)
  const subtotal = Math.round(lines.reduce((s, l) => s + getEffectiveUnitPrice(l) * l.qty, 0));
  const discountTotal = Math.round(lines.reduce((s, l) => s + l.discount, 0));
  const afterLineDiscounts = Math.max(0, subtotal - discountTotal);
  const maxPoints = Math.floor(afterLineDiscounts / pointRate);
  const pointsUsedCount = Math.min(Math.max(0, Number(pointsInput) || 0), maxPoints, customer.points);
  const pointsUsedAmount = pointsUsedCount * pointRate;
  const total = Math.max(0, afterLineDiscounts - pointsUsedAmount);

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
    setPaymentLines([createPaymentLine('Tiền mặt', 0)]);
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
    setPaymentLines([createPaymentLine('Tiền mặt', 0)]);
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
    setPaymentLines([createPaymentLine('Tiền mặt', 0)]);
    setPointsInput('');
  }

  function clearActiveCart() {
    setOrders((prev) => {
      const next = prev.filter((_, i) => i !== activeIdx);
      return next.length > 0 ? next : [newOrder(0)];
    });
    setActiveIdx((a) => (a > 0 ? a - 1 : 0));
    setCustomer(WALK_IN_CUSTOMER);
    setPaymentLines([createPaymentLine('Tiền mặt', 0)]);
    setPointsInput('');
    setPaymentError(null);
  }

  function buildOrderItems() {
    return lines.map((l) => ({
      productId: l.product.id,
      name: l.unit_name !== l.product.unit ? `${l.product.name} (${l.unit_name})` : l.product.name,
      qty: l.qty,
      price: getEffectiveUnitPrice(l),
      unit_name: l.unit_name,
      conversion_factor: l.conversion_factor,
      batch_id: l.batch_id,
      batch_code: l.batch_code,
      discount_percent_override: l.discount_percent_override || undefined,
      discount: l.discount || undefined,
      note: l.note || undefined,
    }));
  }

  async function saveDraft() {
    if (lines.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const created = await createOrder({
        customerId: customer.id,
        channel: 'POS',
        items: buildOrderItems(),
        discount: discountTotal,
        pointsUsedCount: 0,
        payment: paymentLines[0]?.method ?? 'Tiền mặt',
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
    const allocated = paymentLines.reduce((s, p) => s + Math.max(0, Math.round(p.amount || 0)), 0);
    if (allocated < total) {
      setPaymentError(`Chưa đủ tiền thanh toán — còn thiếu ${formatVND(total - allocated)}`);
      return;
    }

    const activePayLines = paymentLines.filter((p) => p.amount > 0);
    for (const p of activePayLines) {
      if (p.method === 'Chuyển khoản/QR' && !p.transaction_ref.trim()) {
        setPaymentError('Vui lòng nhập mã giao dịch VietQR (transaction_ref)');
        return;
      }
    }

    const creditTotal = activePayLines
      .filter((p) => p.method === 'Ghi nợ')
      .reduce((s, p) => s + Math.round(p.amount), 0);
    if (creditTotal > 0) {
      if (customer.id === WALKIN_ID) {
        setPaymentError('Khách lẻ không thể ghi nợ — vui lòng chọn khách quen');
        return;
      }
      if (customer.debt + creditTotal > customer.credit_limit) {
        const rem = Math.max(0, customer.credit_limit - customer.debt);
        setPaymentError(
          `Vượt hạn mức ghi nợ của ${customer.name} (khả dụng ${formatVND(rem)})`,
        );
        return;
      }
    }

    setPaymentError(null);
    setSubmitting(true);
    try {
      const created = await createOrder({
        customerId: customer.id,
        channel: 'POS',
        items: buildOrderItems(),
        discount: discountTotal,
        pointsUsedCount,
        payment: activePayLines[0]?.method ?? 'Tiền mặt',
        payments: activePayLines.map((p) => ({
          method: p.method,
          amount: Math.round(p.amount),
          transaction_ref: p.transaction_ref.trim() || undefined,
        })),
        status: 'Hoàn tất',
        actorRole: role,
      });

      const change = Math.max(0, allocated - created.total);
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
        payments: created.payments,
        cashReceived: allocated,
        change,
        cashier: created.staffName,
        time: `${created.time} · ${created.date}`,
        settings,
      });

      showToast(
        created.pointsEarned > 0
          ? `Thanh toán ${created.id} thành công (+${created.pointsEarned} điểm cho ${customer.name})`
          : `Thanh toán đơn ${created.id} thành công — đã trừ tồn kho`,
      );

      // Refresh live products (stock & batches) & customers (points & debt)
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
        count: o.lines.length,
        amount: o.lines.reduce((s, l) => s + getLineTotal(l), 0),
      })),
    [orders],
  );

  return (
    <div className="space-y-3 h-full min-h-0 flex flex-col">
      {loadError && <ErrorBanner message={loadError} onRetry={loadPosData} />}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(360px,1.05fr)] gap-4 flex-1 min-h-0">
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
            <LineItems
              lines={lines}
              onQty={changeQty}
              onSetQty={setLineQtyExact}
              onRemove={removeLine}
              onPatch={patchLine}
              onChangeUnit={changeLineUnit}
              onChangeBatch={changeLineBatch}
            />
          </div>

          {/* Summary + multi-line payment */}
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
              lines={paymentLines}
              onChangeLines={(next) => {
                setPaymentError(null);
                setPaymentLines(next);
              }}
              total={total}
              customer={customer}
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
