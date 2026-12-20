/* =========================================================================
 * mockApi.ts — Simulated async REST API with latency, error simulation,
 *              in-memory store synced to localStorage, and resetMockApi()
 * ========================================================================= */

import {
  BRANCHES,
  BASE_TOP_PRODUCTS,
  DASHBOARD_SERIES,
  DEFAULT_SETTINGS,
  EXPIRING_ITEMS,
  MOCK_CUSTOMERS,
  MOCK_MOVEMENTS,
  MOCK_ORDERS,
  MOCK_PRODUCTS,
  MOCK_SHIFT,
  MOCK_STAFF_WEIGHTS,
  MOCK_STOCKTAKES,
  MOCK_USERS,
  PAYMENT_METHOD_COLORS,
  WALKIN_ID,
  WALK_IN_CUSTOMER,
  type Customer,
  type DashboardData,
  type MovementType,
  type Order,
  type OrderChannel,
  type OrderItem,
  type OrderPaymentRecord,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductBarcode,
  type Role,
  type ShiftInfo,
  type StockMovement,
  type StockMovementLine,
  type StocktakeLine,
  type StocktakeSession,
  type StoreSettings,
  type Tier,
  type Timeframe,
  type User,
} from '@/data/mockData';

/* ---------- Config & Storage ---------- */

const STORAGE_KEY = 'minimart_mock_db_v2';

export interface MockApiConfig {
  /** Minimum simulated latency in ms (default: 200) */
  minLatencyMs: number;
  /** Maximum simulated latency in ms (default: 450) */
  maxLatencyMs: number;
  /** Optional probability [0..1] of throwing a simulated network error */
  errorRate: number;
}

const config: MockApiConfig = {
  minLatencyMs: 200,
  maxLatencyMs: 450,
  errorRate: 0,
};

let forceNextError: string | null = null;

export function configureMockApi(partial: Partial<MockApiConfig>): void {
  Object.assign(config, partial);
}

export function simulateNextError(message = 'Lỗi kết nối giả lập — vui lòng thử lại'): void {
  forceNextError = message;
}

interface MockDatabase {
  users: User[];
  currentUserId: string | null;
  shift: ShiftInfo;
  products: Product[];
  customers: Customer[];
  orders: Order[];
  movements: StockMovement[];
  stocktakes: StocktakeSession[];
  settings: StoreSettings;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function buildSeedDb(): MockDatabase {
  return {
    users: deepClone(MOCK_USERS),
    currentUserId: null,
    shift: deepClone(MOCK_SHIFT),
    products: deepClone(MOCK_PRODUCTS),
    customers: deepClone(MOCK_CUSTOMERS),
    orders: deepClone(MOCK_ORDERS),
    movements: deepClone(MOCK_MOVEMENTS),
    stocktakes: deepClone(MOCK_STOCKTAKES),
    settings: deepClone(DEFAULT_SETTINGS),
  };
}

function loadDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedDb();
    const parsed = JSON.parse(raw) as Partial<MockDatabase>;
    const seed = buildSeedDb();
    return {
      users: Array.isArray(parsed.users) ? parsed.users : seed.users,
      currentUserId: parsed.currentUserId ?? null,
      shift: parsed.shift ?? seed.shift,
      products: Array.isArray(parsed.products) ? parsed.products : seed.products,
      customers: Array.isArray(parsed.customers) ? parsed.customers : seed.customers,
      orders: Array.isArray(parsed.orders) ? parsed.orders : seed.orders,
      movements: Array.isArray(parsed.movements) ? parsed.movements : seed.movements,
      stocktakes: Array.isArray(parsed.stocktakes) ? parsed.stocktakes : seed.stocktakes,
      settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
    };
  } catch {
    return buildSeedDb();
  }
}

let db: MockDatabase = typeof window !== 'undefined' ? loadDb() : buildSeedDb();

function persist(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetMockApi(): void {
  db = buildSeedDb();
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  persist();
}

/* ---------- Helpers ---------- */

function delay(): Promise<void> {
  const min = Math.max(0, config.minLatencyMs);
  const max = Math.max(min, config.maxLatencyMs);
  const ms = min + Math.floor(Math.random() * (max - min + 1));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request<T>(fn: () => T): Promise<T> {
  await delay();
  if (forceNextError) {
    const msg = forceNextError;
    forceNextError = null;
    throw new Error(msg);
  }
  if (config.errorRate > 0 && Math.random() < config.errorRate) {
    throw new Error('Không thể kết nối máy chủ (lỗi mô phỏng)');
  }
  return deepClone(fn());
}

function todayVN(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function nowTimeVN(): string {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function toIsoDate(vnDate: string): string {
  const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(vnDate);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

function tierForSpent(totalSpent: number, settings: StoreSettings): Tier {
  if (totalSpent >= settings.tierDiamond) return 'Kim cương';
  if (totalSpent >= settings.tierGold) return 'Vàng';
  if (totalSpent >= settings.tierSilver) return 'Bạc';
  return 'Thân thiết';
}

function findActiveUserByRole(role: Role): User {
  return (
    db.users.find((u) => u.role === role && u.active) ??
    db.users.find((u) => u.role === role) ??
    db.users[0]
  );
}

/* ---------- Auth & Role ---------- */

export async function loginByRole(role: Role): Promise<User> {
  return request(() => {
    const user = findActiveUserByRole(role);
    db.currentUserId = user.id;
    db.shift = {
      ...db.shift,
      cashierName: role === 'SALE' ? user.name : db.shift.cashierName,
    };
    persist();
    return user;
  });
}

export async function getCurrentUser(): Promise<User | null> {
  return request(() => {
    if (!db.currentUserId) return null;
    return db.users.find((u) => u.id === db.currentUserId) ?? null;
  });
}

export async function logout(): Promise<void> {
  return request(() => {
    db.currentUserId = null;
    persist();
    return undefined;
  });
}

export async function getCurrentShift(): Promise<ShiftInfo> {
  return request(() => db.shift);
}

export async function getStaffList(): Promise<User[]> {
  return request(() => db.users);
}

export interface CreateStaffPayload {
  name: string;
  phone: string;
  role: Role;
  title?: string;
}

export async function createStaff(payload: CreateStaffPayload): Promise<User> {
  return request(() => {
    const name = payload.name.trim();
    const phone = payload.phone.trim();
    if (!name) throw new Error('Vui lòng nhập họ tên nhân viên');
    if (!/^[0-9\s]{8,12}$/.test(phone)) throw new Error('Số điện thoại không hợp lệ');
    const nextIdx = db.users.length + 1;
    const newUser: User = {
      id: `NV-${String(nextIdx).padStart(2, '0')}`,
      name,
      initials: makeInitials(name),
      title: payload.title ?? (payload.role === 'ADMIN' ? 'Quản lý cửa hàng' : 'Thu ngân'),
      role: payload.role,
      phone,
      active: true,
    };
    db.users.push(newUser);
    persist();
    return newUser;
  });
}

export async function toggleStaffStatus(staffId: string): Promise<User> {
  return request(() => {
    const user = db.users.find((u) => u.id === staffId);
    if (!user) throw new Error('Không tìm thấy nhân viên');
    user.active = !user.active;
    persist();
    return user;
  });
}

/* ---------- POS & Products ---------- */

export interface ProductFilters {
  query?: string;
  category?: string;
  location?: 'Tất cả' | Product['location'];
  stockStatus?: 'Tất cả' | 'Sắp hết hàng' | 'Hết hàng' | 'Còn nhiều';
}

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  return request(() => {
    const q = (filters.query ?? '').trim().toLowerCase();
    return db.products.filter((p) => {
      if (filters.category && filters.category !== 'Tất cả' && p.category !== filters.category) {
        return false;
      }
      if (filters.location && filters.location !== 'Tất cả' && p.location !== filters.location) {
        return false;
      }
      if (filters.stockStatus === 'Sắp hết hàng' && !(p.stock > 0 && p.stock <= p.minStock)) {
        return false;
      }
      if (filters.stockStatus === 'Hết hàng' && p.stock !== 0) {
        return false;
      }
      if (filters.stockStatus === 'Còn nhiều' && p.stock <= p.minStock) {
        return false;
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          (p.product_barcodes ?? []).some((pb) => pb.barcode.toLowerCase().includes(q))
        );
      }
      return true;
    });
  });
}

export interface BarcodeLookupResult {
  product: Product;
  matchedBarcode: ProductBarcode | null;
}

export async function findProductByBarcode(code: string): Promise<BarcodeLookupResult | null> {
  return request(() => {
    const normalized = code.trim().toLowerCase();
    if (!normalized) return null;

    // 1. Check multi-unit product_barcodes first
    for (const p of db.products) {
      const match = (p.product_barcodes ?? []).find(
        (pb) => pb.barcode.toLowerCase() === normalized,
      );
      if (match) {
        return { product: p, matchedBarcode: match };
      }
    }

    // 2. Fallback to base barcode or SKU (including PLU01, etc.)
    const found =
      db.products.find(
        (p) => p.barcode.toLowerCase() === normalized || p.sku.toLowerCase() === normalized,
      ) ?? null;

    if (!found) return null;
    const defaultUnit =
      (found.product_barcodes ?? []).find((pb) => pb.conversion_factor === 1) ?? null;
    return { product: found, matchedBarcode: defaultUnit };
  });
}

export type UpsertProductPayload = Omit<Product, 'id'> & { id?: string };

export async function upsertProduct(payload: UpsertProductPayload): Promise<Product> {
  return request(() => {
    if (!payload.name.trim()) throw new Error('Vui lòng nhập tên sản phẩm');
    if (payload.sellPrice <= 0) throw new Error('Giá bán phải lớn hơn 0');
    if (payload.costPrice < 0) throw new Error('Giá vốn không hợp lệ');

    if (payload.id) {
      const idx = db.products.findIndex((p) => p.id === payload.id);
      if (idx !== -1) {
        const updated: Product = { ...db.products[idx], ...payload, id: payload.id, name: payload.name.trim() };
        db.products[idx] = updated;
        persist();
        return updated;
      }
    }

    const newProduct: Product = {
      ...payload,
      id: payload.id ?? `p${Date.now()}`,
      name: payload.name.trim(),
    };
    db.products.unshift(newProduct);
    persist();
    return newProduct;
  });
}

export async function adjustStock(
  productId: string,
  delta: number,
  reason: string,
): Promise<Product> {
  return request(() => {
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error('Không tìm thấy sản phẩm');
    if (delta === 0) throw new Error('Số lượng điều chỉnh phải khác 0');
    const nextStock = Math.max(0, product.stock + delta);
    const actualDelta = nextStock - product.stock;
    product.stock = nextStock;

    const actor = db.users.find((u) => u.id === db.currentUserId)?.name ?? 'Hệ thống';
    const seq = db.movements.length + 1;
    const movement: StockMovement = {
      id: `DC-${String(seq).padStart(4, '0')}`,
      date: todayVN(),
      type: 'Điều chỉnh',
      supplier: '—',
      note: `${reason.trim() || 'Điều chỉnh tồn kho nhanh'} (${product.sku}: ${actualDelta > 0 ? `+${actualDelta}` : actualDelta})`,
      lines: [
        {
          productId: product.id,
          name: product.name,
          qty: actualDelta,
          unitCost: product.costPrice,
          unitSell: product.sellPrice,
        },
      ],
      itemCount: 1,
      total: actualDelta * product.costPrice,
      status: 'Hoàn tất',
      createdBy: actor,
    };
    db.movements.unshift(movement);
    persist();
    return product;
  });
}

/* ---------- Orders ---------- */

export interface OrderFilters {
  query?: string;
  status?: OrderStatus | 'Tất cả';
  payment?: PaymentMethod | 'Tất cả';
  dateFrom?: string;
  dateTo?: string;
  customerId?: string;
}

export async function getOrders(filters: OrderFilters = {}): Promise<Order[]> {
  return request(() => {
    const q = (filters.query ?? '').trim().toLowerCase();
    const qDigits = q.replace(/\s/g, '');
    return db.orders
      .filter((o) => {
        if (filters.status && filters.status !== 'Tất cả' && o.status !== filters.status) {
          return false;
        }
        if (filters.payment && filters.payment !== 'Tất cả' && o.payment !== filters.payment) {
          return false;
        }
        if (filters.customerId && o.customerId !== filters.customerId) {
          return false;
        }
        const iso = toIsoDate(o.date);
        if (filters.dateFrom && iso < filters.dateFrom) return false;
        if (filters.dateTo && iso > filters.dateTo) return false;
        if (q) {
          return (
            o.id.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            (o.phone !== '—' && o.phone.replace(/\s/g, '').includes(qDigits))
          );
        }
        return true;
      });
  });
}

export async function getOrderById(id: string): Promise<Order | null> {
  return request(() => db.orders.find((o) => o.id === id) ?? null);
}

export interface CreateOrderPaymentLine {
  method: PaymentMethod;
  amount: number;
  transaction_ref?: string;
  note?: string;
}

export interface CreateOrderPayload {
  customerId: string;
  channel?: OrderChannel;
  items: OrderItem[];
  discount: number;
  pointsUsedCount?: number;
  payment: PaymentMethod;
  payments?: CreateOrderPaymentLine[];
  cashReceived?: number;
  status?: 'Hoàn tất' | 'Chờ thanh toán';
  note?: string;
  actorRole?: Role;
}

function roundQty(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  return request(() => {
    if (!payload.items.length) throw new Error('Giỏ hàng đang trống');

    const status = payload.status ?? 'Hoàn tất';
    const pointRate = db.settings.pointRate || 10000;
    const customer =
      payload.customerId === WALKIN_ID
        ? WALK_IN_CUSTOMER
        : db.customers.find((c) => c.id === payload.customerId) ?? WALK_IN_CUSTOMER;

    const actor =
      (db.currentUserId && db.users.find((u) => u.id === db.currentUserId)) ||
      findActiveUserByRole(payload.actorRole ?? 'SALE');

    const subtotal = Math.round(payload.items.reduce((s, i) => s + i.price * i.qty, 0));
    const pointsUsedCount = Math.min(
      Math.max(0, Math.floor(payload.pointsUsedCount ?? 0)),
      customer.id === WALKIN_ID ? 0 : customer.points,
    );
    const pointsUsedAmount = Math.min(pointsUsedCount * pointRate, Math.max(0, subtotal - payload.discount));
    const total = Math.max(0, Math.round(subtotal - payload.discount - pointsUsedAmount));
    const pointsEarned =
      status === 'Hoàn tất' && customer.id !== WALKIN_ID ? Math.floor(total / pointRate) : 0;

    // Validate multi-line order_payments
    const nowTime = nowTimeVN();
    let paymentRecords: OrderPaymentRecord[] = [];
    let primaryMethod: PaymentMethod = payload.payment;
    let creditAmount = 0;

    if (status === 'Hoàn tất') {
      const rawLines: CreateOrderPaymentLine[] =
        payload.payments && payload.payments.length > 0
          ? payload.payments.filter((p) => p.amount > 0)
          : [
              {
                method: payload.payment,
                amount: payload.payment === 'Tiền mặt' && typeof payload.cashReceived === 'number'
                  ? payload.cashReceived
                  : total,
                note: payload.note,
              },
            ];

      const paidSum = rawLines.reduce((s, p) => s + Math.round(p.amount), 0);
      if (paidSum < total) {
        throw new Error(
          `Chưa đủ tiền thanh toán — còn thiếu ${(total - paidSum).toLocaleString('vi-VN')}đ`,
        );
      }

      // Check VietQR transaction_ref
      for (const line of rawLines) {
        if (line.method === 'Chuyển khoản/QR' && !(line.transaction_ref ?? '').trim()) {
          throw new Error('Vui lòng nhập mã giao dịch VietQR (transaction_ref)');
        }
      }

      // Check customer credit_limit for debt payments
      creditAmount = rawLines
        .filter((p) => p.method === 'Ghi nợ')
        .reduce((s, p) => s + Math.round(p.amount), 0);

      if (creditAmount > 0) {
        if (customer.id === WALKIN_ID) {
          throw new Error('Khách lẻ không thể ghi nợ — vui lòng chọn khách quen');
        }
        const remaining = Math.max(0, customer.credit_limit - customer.debt);
        if (customer.debt + creditAmount > customer.credit_limit) {
          throw new Error(
            `Vượt hạn mức ghi nợ của ${customer.name} (còn ${remaining.toLocaleString('vi-VN')}đ / hạn mức ${customer.credit_limit.toLocaleString('vi-VN')}đ)`,
          );
        }
      }

      primaryMethod = rawLines[0]?.method ?? payload.payment;
      const changeTotal = Math.max(0, paidSum - total);

      paymentRecords = rawLines.map((line, idx) => {
        const isLastCash =
          line.method === 'Tiền mặt' &&
          changeTotal > 0 &&
          idx === rawLines.map((l) => l.method).lastIndexOf('Tiền mặt');
        const netAmount = Math.round(line.amount) - (isLastCash ? changeTotal : 0);
        const note =
          line.note ??
          (line.method === 'Tiền mặt' && changeTotal > 0 && isLastCash
            ? `Khách đưa ${Math.round(line.amount).toLocaleString('vi-VN')}đ — thối ${changeTotal.toLocaleString('vi-VN')}đ`
            : line.method === 'Chuyển khoản/QR'
              ? `VietQR — mã GD: ${line.transaction_ref?.trim()}`
              : line.method === 'Ghi nợ'
                ? `Ghi nợ vào tài khoản ${customer.name}`
                : `Thanh toán ${line.method}`);
        return {
          time: nowTime,
          method: line.method,
          amount: Math.max(0, netAmount),
          note,
          transaction_ref: line.transaction_ref?.trim() || undefined,
        };
      });
    }

    // Validate & deduct stock (supporting conversion_factor, decimal weighable qty & batch qty_on_hand)
    if (status === 'Hoàn tất') {
      for (const item of payload.items) {
        const product = db.products.find((p) => p.id === item.productId);
        if (!product) continue;
        const baseQty = roundQty(item.qty * (item.conversion_factor ?? 1));
        if (product.stock + 1e-6 < baseQty) {
          throw new Error(
            `Sản phẩm "${product.name}" chỉ còn ${product.stock.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} ${product.unit} trong kho`,
          );
        }
        if (item.batch_id) {
          const batch = (product.batches ?? []).find((b) => b.id === item.batch_id);
          if (batch && batch.qty_on_hand + 1e-6 < baseQty) {
            throw new Error(
              `Lô ${batch.batch_code} chỉ còn ${batch.qty_on_hand.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} ${product.unit}`,
            );
          }
        }
      }

      for (const item of payload.items) {
        const product = db.products.find((p) => p.id === item.productId);
        if (!product) continue;
        const baseQty = roundQty(item.qty * (item.conversion_factor ?? 1));
        product.stock = Math.max(0, roundQty(product.stock - baseQty));
        if (item.batch_id) {
          const batch = (product.batches ?? []).find((b) => b.id === item.batch_id);
          if (batch) {
            batch.qty_on_hand = Math.max(0, roundQty(batch.qty_on_hand - baseQty));
          }
        }
      }
    }

    // Update customer points, debt & lifetime stats
    if (status === 'Hoàn tất' && customer.id !== WALKIN_ID) {
      const target = db.customers.find((c) => c.id === customer.id);
      if (target) {
        target.points = Math.max(0, target.points - pointsUsedCount + pointsEarned);
        target.totalSpent += total;
        target.orders += 1;
        target.lastPurchase = todayVN();
        if (creditAmount > 0) {
          target.debt += creditAmount;
        }
        target.tier = tierForSpent(target.totalSpent, db.settings);
      }
    }

    const seq = 383 + db.orders.length;
    const today = todayVN();
    const orderId = `HD-${today.slice(8, 10)}${today.slice(3, 5)}-${String(seq).padStart(4, '0')}`;

    const paymentSummary = paymentRecords
      .map(
        (p) =>
          `${p.method} ${p.amount.toLocaleString('vi-VN')}đ${p.transaction_ref ? ` (ref: ${p.transaction_ref})` : ''}`,
      )
      .join(' + ');

    const auditLog =
      status === 'Hoàn tất'
        ? [
            { time: nowTime, actor: actor.name, action: 'Tạo đơn tại quầy POS' },
            { time: nowTime, actor: actor.name, action: `Thanh toán: ${paymentSummary}` },
            ...(creditAmount > 0
              ? [{ time: nowTime, actor: 'Hệ thống', action: `Ghi nợ +${creditAmount.toLocaleString('vi-VN')}đ cho ${customer.name}` }]
              : []),
            ...(pointsEarned > 0
              ? [{ time: nowTime, actor: 'Hệ thống', action: `Cộng +${pointsEarned} điểm cho ${customer.name}` }]
              : []),
            { time: nowTime, actor: 'Hệ thống', action: 'Tự động trừ tồn kho (gồm lô & quy cách), hoàn tất đơn hàng' },
          ]
        : [
            { time: nowTime, actor: actor.name, action: 'Tạo đơn — lưu tạm chờ thanh toán' },
          ];

    const newOrder: Order = {
      id: orderId,
      date: today,
      time: nowTime,
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      staffId: actor.id,
      staffName: actor.name,
      channel: payload.channel ?? 'POS',
      items: deepClone(payload.items),
      subtotal,
      discount: payload.discount,
      pointsUsed: pointsUsedAmount,
      pointsEarned,
      total,
      payment: primaryMethod,
      status,
      payments: paymentRecords,
      auditLog,
    };

    db.orders.unshift(newOrder);
    persist();
    return newOrder;
  });
}

export interface RefundResult {
  order: Order;
  outcome: 'APPROVED' | 'PENDING_APPROVAL';
  message: string;
}

export async function refundOrCancelOrder(
  id: string,
  reason: string,
  actorRole: Role,
): Promise<RefundResult> {
  return request(() => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error('Không tìm thấy đơn hàng');
    const cleanReason = reason.trim();
    if (cleanReason.length < 5) {
      throw new Error('Vui lòng nhập lý do tối thiểu 5 ký tự');
    }

    if (order.status === 'Đã hủy' || order.status === 'Hoàn tiền') {
      throw new Error('Đơn hàng này đã được hủy hoặc hoàn tiền trước đó');
    }

    const actor =
      (db.currentUserId && db.users.find((u) => u.id === db.currentUserId && u.role === actorRole)) ||
      findActiveUserByRole(actorRole);
    const nowTime = nowTimeVN();
    const hadPayment = order.payments.some((p) => p.amount > 0);
    const wasFinalized = order.status === 'Hoàn tất' || (order.status === 'Chờ duyệt hủy' && hadPayment);

    // SALE cannot unilaterally finalize refund/cancel -> flag as pending approval
    if (actorRole === 'SALE') {
      if (order.status === 'Chờ duyệt hủy') {
        throw new Error('Đơn hàng đang chờ ADMIN phê duyệt');
      }
      order.status = 'Chờ duyệt hủy';
      order.auditLog.push({
        time: nowTime,
        actor: actor.name,
        action: `SALE gửi yêu cầu ${wasFinalized ? 'hoàn tiền' : 'hủy đơn'} — "${cleanReason}" (chờ ADMIN duyệt)`,
      });
      persist();
      return {
        order,
        outcome: 'PENDING_APPROVAL',
        message: 'Đã gửi yêu cầu — đơn đã gắn cờ chờ ADMIN phê duyệt',
      };
    }

    // ADMIN approves: finalize status, restore stock, reverse customer points & record refund
    order.status = wasFinalized ? 'Hoàn tiền' : 'Đã hủy';

    if (wasFinalized) {
      // Restore stock (with conversion_factor & batch qty_on_hand)
      for (const item of order.items) {
        const product = db.products.find((p) => p.id === item.productId);
        if (product) {
          const baseQty = roundQty(item.qty * (item.conversion_factor ?? 1));
          product.stock = roundQty(product.stock + baseQty);
          if (item.batch_id) {
            const batch = (product.batches ?? []).find((b) => b.id === item.batch_id);
            if (batch) {
              batch.qty_on_hand = roundQty(batch.qty_on_hand + baseQty);
            }
          }
        }
      }

      // Calculate debt paid on this order to reverse on customer
      const debtPaid = order.payments
        .filter((p) => p.method === 'Ghi nợ' && p.amount > 0)
        .reduce((s, p) => s + p.amount, 0);

      // Record negative refund payment
      const paidMethod = order.payments[0]?.method ?? order.payment;
      if (hadPayment) {
        order.payments.push({
          time: nowTime,
          method: paidMethod,
          amount: -order.total,
          note: `Hoàn tiền: ${cleanReason}`,
        });
      }

      // Reverse customer loyalty points, spend & debt
      if (order.customerId !== WALKIN_ID) {
        const customer = db.customers.find((c) => c.id === order.customerId);
        if (customer) {
          const pointRate = db.settings.pointRate || 10000;
          const usedPointsCount = Math.floor(order.pointsUsed / pointRate);
          customer.points = Math.max(0, customer.points - order.pointsEarned + usedPointsCount);
          customer.totalSpent = Math.max(0, customer.totalSpent - order.total);
          customer.orders = Math.max(0, customer.orders - 1);
          if (debtPaid > 0) {
            customer.debt = Math.max(0, customer.debt - debtPaid);
          }
          customer.tier = tierForSpent(customer.totalSpent, db.settings);
        }
      }
    }

    order.auditLog.push({
      time: nowTime,
      actor: actor.name,
      action: wasFinalized
        ? `ADMIN duyệt hoàn tiền ${order.total.toLocaleString('vi-VN')}đ — "${cleanReason}" (đã hoàn kho & trừ điểm)`
        : `ADMIN duyệt hủy đơn — "${cleanReason}"`,
    });

    persist();
    return {
      order,
      outcome: 'APPROVED',
      message: wasFinalized
        ? 'Đã duyệt hoàn tiền — tồn kho và điểm khách hàng đã được hoàn lại'
        : 'Đã hủy đơn hàng thành công',
    };
  });
}

/* ---------- Inventory ---------- */

export async function getStockMovements(type?: MovementType): Promise<StockMovement[]> {
  return request(() => {
    if (!type) return db.movements;
    return db.movements.filter((m) => m.type === type);
  });
}

export interface CreateStockMovementPayload {
  type: MovementType;
  supplier: string;
  note?: string;
  status?: 'Nháp' | 'Hoàn tất';
  lines: {
    productId: string;
    qty: number;
    unitCost?: number;
    unitSell?: number;
  }[];
}

export async function createStockMovement(
  payload: CreateStockMovementPayload,
): Promise<StockMovement> {
  return request(() => {
    const validLines = payload.lines.filter((l) => l.productId && l.qty !== 0);
    if (validLines.length === 0) throw new Error('Vui lòng thêm ít nhất một dòng sản phẩm hợp lệ');
    if (payload.type === 'Nhập hàng' && !payload.supplier.trim()) {
      throw new Error('Vui lòng nhập tên nhà cung cấp');
    }

    const status = payload.status ?? 'Hoàn tất';
    const movementLines: StockMovementLine[] = [];
    let total = 0;

    for (const line of validLines) {
      const product = db.products.find((p) => p.id === line.productId);
      if (!product) continue;

      const unitCost = typeof line.unitCost === 'number' && line.unitCost >= 0 ? line.unitCost : product.costPrice;
      const unitSell = typeof line.unitSell === 'number' && line.unitSell > 0 ? line.unitSell : undefined;
      const qtyAbs = Math.abs(line.qty);

      if (status === 'Hoàn tất') {
        if (payload.type === 'Nhập hàng') {
          product.stock += qtyAbs;
          if (typeof line.unitCost === 'number' && line.unitCost > 0) {
            product.costPrice = line.unitCost;
          }
          if (unitSell) {
            product.sellPrice = unitSell;
          }
        } else if (payload.type === 'Xuất hủy') {
          product.stock = Math.max(0, product.stock - qtyAbs);
        } else {
          product.stock = Math.max(0, product.stock + line.qty);
        }
      }

      const signedQty =
        payload.type === 'Xuất hủy' ? -qtyAbs : payload.type === 'Nhập hàng' ? qtyAbs : line.qty;
      total += signedQty * unitCost;
      movementLines.push({
        productId: product.id,
        name: product.name,
        qty: signedQty,
        unitCost,
        unitSell,
      });
    }

    const prefix = payload.type === 'Nhập hàng' ? 'PN' : payload.type === 'Xuất hủy' ? 'PX' : 'DC';
    const seq = db.movements.length + 70;
    const actor = db.users.find((u) => u.id === db.currentUserId)?.name ?? findActiveUserByRole('ADMIN').name;

    const movement: StockMovement = {
      id: `${prefix}-${String(seq).padStart(4, '0')}`,
      date: todayVN(),
      type: payload.type,
      supplier: payload.supplier.trim() || '—',
      note: payload.note?.trim(),
      lines: movementLines,
      itemCount: movementLines.length,
      total,
      status,
      createdBy: actor,
    };

    db.movements.unshift(movement);
    persist();
    return movement;
  });
}

export async function getStocktakes(): Promise<StocktakeSession[]> {
  return request(() => db.stocktakes);
}

export interface StocktakeVarianceResult {
  session: StocktakeSession;
  adjustedCount: number;
  movement: StockMovement | null;
}

export async function applyStocktakeVariance(
  sessionId: string,
  updatedLines?: StocktakeLine[],
): Promise<StocktakeVarianceResult> {
  return request(() => {
    const session = db.stocktakes.find((s) => s.id === sessionId);
    if (!session) throw new Error('Không tìm thấy phiên kiểm kê');
    if (session.status === 'Đã chốt') throw new Error('Phiên kiểm kê này đã được chốt');

    if (updatedLines && updatedLines.length > 0) {
      session.lines = deepClone(updatedLines);
    }

    const movementLines: StockMovementLine[] = [];
    let varianceTotal = 0;

    for (const line of session.lines) {
      const diff = line.actual - line.system;
      if (diff === 0) continue;
      const product = db.products.find(
        (p) => p.id === line.productId || p.sku === line.sku,
      );
      if (product) {
        product.stock = Math.max(0, line.actual);
        const value = diff * product.costPrice;
        varianceTotal += value;
        movementLines.push({
          productId: product.id,
          name: product.name,
          qty: diff,
          unitCost: product.costPrice,
          unitSell: product.sellPrice,
        });
      }
    }

    session.status = 'Đã chốt';
    let movement: StockMovement | null = null;
    if (movementLines.length > 0) {
      const actor = db.users.find((u) => u.id === db.currentUserId)?.name ?? findActiveUserByRole('ADMIN').name;
      movement = {
        id: `DC-${String(db.movements.length + 10).padStart(4, '0')}`,
        date: todayVN(),
        type: 'Điều chỉnh',
        supplier: '—',
        note: `Cân bằng tồn kho từ phiên kiểm kê ${session.id}`,
        lines: movementLines,
        itemCount: movementLines.length,
        total: varianceTotal,
        status: 'Hoàn tất',
        createdBy: actor,
      };
      db.movements.unshift(movement);
    }

    persist();
    return {
      session,
      adjustedCount: movementLines.length,
      movement,
    };
  });
}

/* ---------- Customers ---------- */

export interface CustomerFilters {
  query?: string;
  segment?: 'Tất cả' | 'Khách lẻ' | 'Thân thiết' | 'VIP' | 'Có công nợ';
  tier?: Tier;
}

export function getCustomerSegment(c: Customer): Exclude<NonNullable<CustomerFilters['segment']>, 'Tất cả'> {
  if (c.debt > 0) return 'Có công nợ';
  if (c.id === WALKIN_ID || c.phone === '—') return 'Khách lẻ';
  if (c.tier === 'Vàng' || c.tier === 'Kim cương') return 'VIP';
  return 'Thân thiết';
}

export async function getCustomers(filters: CustomerFilters = {}): Promise<Customer[]> {
  return request(() => {
    const q = (filters.query ?? '').trim().toLowerCase().replace(/\s/g, '');
    return db.customers.filter((c) => {
      if (filters.segment && filters.segment !== 'Tất cả' && getCustomerSegment(c) !== filters.segment) {
        return false;
      }
      if (filters.tier && c.tier !== filters.tier) {
        return false;
      }
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.phone.replace(/\s/g, '').includes(q)
        );
      }
      return true;
    });
  });
}

export async function getCustomerPurchaseHistory(customerIdOrPhone: string): Promise<Order[]> {
  return request(() => {
    if (!customerIdOrPhone || customerIdOrPhone === WALKIN_ID || customerIdOrPhone === '—') {
      return [];
    }
    return db.orders.filter(
      (o) => o.customerId === customerIdOrPhone || (o.phone !== '—' && o.phone === customerIdOrPhone),
    );
  });
}

export type UpsertCustomerPayload = Omit<Customer, 'id'> & { id?: string };

export async function upsertCustomer(payload: UpsertCustomerPayload): Promise<Customer> {
  return request(() => {
    const name = payload.name.trim();
    const phone = payload.phone.trim();
    if (!name) throw new Error('Vui lòng nhập họ tên khách hàng');
    if (!/^[0-9\s]{8,12}$/.test(phone)) throw new Error('Số điện thoại không hợp lệ (8-12 số)');

    if (payload.id) {
      const idx = db.customers.findIndex((c) => c.id === payload.id);
      if (idx !== -1) {
        const updated: Customer = { ...db.customers[idx], ...payload, id: payload.id, name, phone };
        db.customers[idx] = updated;
        persist();
        return updated;
      }
    }

    const nextId = `KH-${String(121 + db.customers.length).padStart(4, '0')}`;
    const newCustomer: Customer = {
      ...payload,
      id: payload.id ?? nextId,
      name,
      phone,
    };
    db.customers.unshift(newCustomer);
    persist();
    return newCustomer;
  });
}

export async function adjustLoyaltyPoints(
  customerId: string,
  delta: number,
  reason: string,
): Promise<Customer> {
  return request(() => {
    const customer = db.customers.find((c) => c.id === customerId);
    if (!customer) throw new Error('Không tìm thấy khách hàng');
    if (reason.trim().length < 5) {
      throw new Error('Vui lòng ghi rõ lý do điều chỉnh (tối thiểu 5 ký tự)');
    }
    if (delta === 0) throw new Error('Số điểm điều chỉnh phải khác 0');
    const nextPoints = customer.points + delta;
    if (nextPoints < 0) {
      throw new Error(`Không thể trừ quá ${customer.points.toLocaleString('vi-VN')} điểm đang có`);
    }
    customer.points = nextPoints;
    persist();
    return customer;
  });
}

/* ---------- Settings ---------- */

export async function getSettings(): Promise<StoreSettings> {
  return request(() => db.settings);
}

export async function updateSettings(partial: Partial<StoreSettings>): Promise<StoreSettings> {
  return request(() => {
    db.settings = { ...db.settings, ...partial };
    persist();
    return db.settings;
  });
}

/* ---------- Dashboard ---------- */

export async function getDashboardData(
  timeframe: Timeframe,
  branchId = 'all',
): Promise<DashboardData> {
  return request(() => {
    const branchFactor = BRANCHES.find((b) => b.id === branchId)?.factor ?? 1;
    const preset = DASHBOARD_SERIES[timeframe];
    const rnd = (v: number) => Math.round((v * branchFactor) / 1000) * 1000;
    const series = preset.series.map((pt) => ({
      label: pt.label,
      revenue: rnd(pt.revenue),
      orders: Math.round(pt.orders * branchFactor),
    }));
    const revenue = series.reduce((s, pt) => s + pt.revenue, 0);
    const orders = series.reduce((s, pt) => s + pt.orders, 0);

    const payments = (
      [
        ['Tiền mặt', 0.42],
        ['Chuyển khoản/QR', 0.31],
        ['Ví điện tử', 0.15],
        ['Thẻ', 0.12],
      ] as [PaymentMethod, number][]
    ).map(([method, share]) => ({
      method,
      amount: Math.round((revenue * share) / 1000) * 1000,
      color: PAYMENT_METHOD_COLORS[method],
    }));

    const topProducts = BASE_TOP_PRODUCTS.map((t) => ({
      ...t,
      qty: Math.max(1, Math.round(t.qty * preset.topScale * branchFactor)),
      revenue: Math.round((t.revenue * preset.topScale * branchFactor) / 1000) * 1000,
    }));

    const staff = MOCK_STAFF_WEIGHTS.map(({ userId, share }) => {
      const user = db.users.find((u) => u.id === userId);
      return {
        name: user?.name ?? userId,
        role: user?.title ?? 'Nhân viên',
        orders: Math.round(orders * share),
        revenue: Math.round((revenue * share) / 1000) * 1000,
      };
    });

    // Reflect live stock counts in expiring items where matching SKU exists
    const expiringItems = EXPIRING_ITEMS.map((item) => {
      const live = db.products.find((p) => p.sku === item.sku);
      return live ? { ...item, stock: live.stock } : item;
    });

    return {
      series,
      labelEvery: preset.labelEvery,
      deltas: preset.deltas,
      payments,
      topProducts,
      staff,
      expiringItems,
      recentOrders: db.orders.slice(0, 5),
    };
  });
}
