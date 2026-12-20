/* =========================================================================
 * mockData.ts — SINGLE source of all mock data & types for the Mini Mart app
 * ========================================================================= */

/* ---------- Shared & Navigation ---------- */

export type Role = 'SALE' | 'ADMIN';

export type PageId =
  | 'dashboard'
  | 'pos'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'settings';

export interface NavItem {
  id: PageId;
  label: string;
  icon: string;
  roles: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', roles: ['ADMIN'] },
  { id: 'pos', label: 'Bán hàng (POS)', icon: 'ShoppingCart', roles: ['SALE', 'ADMIN'] },
  { id: 'orders', label: 'Quản lý đơn hàng', icon: 'ReceiptText', roles: ['SALE', 'ADMIN'] },
  { id: 'inventory', label: 'Quản lý kho', icon: 'Package', roles: ['ADMIN'] },
  { id: 'customers', label: 'Quản lý khách hàng', icon: 'Users', roles: ['ADMIN'] },
  { id: 'settings', label: 'Thiết lập chung', icon: 'Settings', roles: ['ADMIN'] },
];

export function pagesForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export const PAGE_META: Record<PageId, { title: string; desc: string }> = {
  dashboard: { title: 'Dashboard', desc: 'Tổng quan hoạt động cửa hàng' },
  pos: { title: 'Bán hàng (POS)', desc: 'Tạo hóa đơn và thu tiền tại quầy' },
  orders: { title: 'Quản lý đơn hàng', desc: 'Theo dõi và tra cứu hóa đơn đã bán' },
  inventory: { title: 'Quản lý kho', desc: 'Kiểm kê tồn kho và nhập hàng' },
  customers: { title: 'Quản lý khách hàng', desc: 'Thông tin và điểm tích lũy khách hàng' },
  settings: { title: 'Thiết lập chung', desc: 'Cấu hình cửa hàng, hóa đơn và thanh toán' },
};

export const STORE_NAME = 'MiniMart Hoa Sen';

export const ROLE_LABEL: Record<Role, string> = {
  SALE: 'SALE',
  ADMIN: 'ADMIN',
};

export const CASH_DENOMINATIONS = [50000, 100000, 200000, 500000] as const;

export const CATEGORIES = [
  'Tất cả',
  'Đồ uống',
  'Bánh kẹo',
  'Sữa & Trứng',
  'Gia vị',
  'Gia dụng',
  'Tươi sống',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type CategoryName = Exclude<Category, 'Tất cả'>;
export const CATEGORY_NAMES: readonly CategoryName[] = CATEGORIES.filter(
  (c): c is CategoryName => c !== 'Tất cả',
);

/* ---------- Users / Staff ---------- */

export interface User {
  id: string;
  name: string;
  initials: string;
  title: string;
  role: Role;
  phone: string;
  active: boolean;
}

export const MOCK_USERS: User[] = [
  { id: 'NV-01', name: 'Nguyễn Văn Hùng', initials: 'NH', title: 'Quản lý cửa hàng', role: 'ADMIN', phone: '0903 100 201', active: true },
  { id: 'NV-02', name: 'Trần Thị Mai', initials: 'TM', title: 'Thu ngân', role: 'SALE', phone: '0905 448 776', active: true },
  { id: 'NV-03', name: 'Lê Văn Cường', initials: 'LC', title: 'Thu ngân', role: 'SALE', phone: '0356 220 119', active: true },
  { id: 'NV-04', name: 'Phạm Thu Trang', initials: 'PT', title: 'Thu ngân', role: 'SALE', phone: '0977 654 002', active: false },
];

/* ---------- Shift ---------- */

export interface ShiftInfo {
  label: string;
  startedAt: string;
  open: boolean;
  cashierName: string;
}

export const MOCK_SHIFT: ShiftInfo = {
  label: 'Ca sáng',
  startedAt: '07:00',
  open: true,
  cashierName: 'Trần Thị Mai',
};

/* ---------- Products ---------- */

export type ProductLocation = 'Kho' | 'Kệ';

export interface ProductBarcode {
  barcode: string;
  unit_name: string;
  conversion_factor: number;
  sell_price_override?: number;
}

export interface ProductBatch {
  id: string;
  batch_code: string;
  product_id: string;
  expiry_date: string; // YYYY-MM-DD
  qty_on_hand: number;
  discount_percent_override?: number;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  location: ProductLocation;
  category: CategoryName;
  image: string;
  /* PostgreSQL POS schema extensions */
  is_weighable?: boolean;
  is_pos_quick_key?: boolean;
  quick_key_order?: number;
  product_barcodes?: ProductBarcode[];
  batches?: ProductBatch[];
}

export const REFERENCE_TODAY_ISO = '2026-12-20';
export const NEAR_EXPIRY_DAYS = 7;

export function getDaysUntilExpiry(expiryDate: string, refIso = REFERENCE_TODAY_ISO): number {
  const exp = new Date(`${expiryDate}T00:00:00`);
  const ref = new Date(`${refIso}T00:00:00`);
  return Math.round((exp.getTime() - ref.getTime()) / 86400000);
}

export function getNearestExpiringBatch(product: Product): (ProductBatch & { daysLeft: number }) | null {
  const active = (product.batches ?? [])
    .filter((b) => b.qty_on_hand > 0)
    .map((b) => ({ ...b, daysLeft: getDaysUntilExpiry(b.expiry_date) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
  return active[0] ?? null;
}

export const PRODUCT_LOCATIONS: readonly ProductLocation[] = ['Kho', 'Kệ'];

const img = (id: string) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&h=650&w=940`;

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p01', sku: 'MM-0001', barcode: '8934563100012', name: 'Sữa tươi Vinamilk 180ml', unit: 'hộp',
    costPrice: 5200, sellPrice: 6500, stock: 120, minStock: 30, location: 'Kệ', category: 'Sữa & Trứng', image: img('14534512'),
    product_barcodes: [
      { barcode: '8934563100012', unit_name: 'hộp', conversion_factor: 1 },
      { barcode: '8934563100013', unit_name: 'lốc 4', conversion_factor: 4, sell_price_override: 25000 },
      { barcode: '8934563100014', unit_name: 'thùng 48', conversion_factor: 48, sell_price_override: 295000 },
    ],
    batches: [
      { id: 'b01-1', batch_code: 'LO-VNM-2212', product_id: 'p01', expiry_date: '2026-12-22', qty_on_hand: 24, discount_percent_override: 30 },
      { id: 'b01-2', batch_code: 'LO-VNM-0327', product_id: 'p01', expiry_date: '2027-03-15', qty_on_hand: 96 },
    ],
  },
  {
    id: 'p02', sku: 'MM-0002', barcode: '8934563100029', name: 'Mì Hảo Hảo tôm chua cay', unit: 'gói',
    costPrice: 3600, sellPrice: 4500, stock: 240, minStock: 50, location: 'Kho', category: 'Gia vị', image: img('28947809'),
    product_barcodes: [
      { barcode: '8934563100029', unit_name: 'gói', conversion_factor: 1 },
      { barcode: '8934563100030', unit_name: 'thùng 30', conversion_factor: 30, sell_price_override: 129000 },
    ],
  },
  {
    id: 'p03', sku: 'MM-0003', barcode: '8934563100036', name: 'Coca-Cola 330ml', unit: 'lon',
    costPrice: 7200, sellPrice: 9000, stock: 84, minStock: 40, location: 'Kệ', category: 'Đồ uống', image: img('9149417'),
    product_barcodes: [
      { barcode: '8934563100036', unit_name: 'lon', conversion_factor: 1 },
      { barcode: '8934563100037', unit_name: 'lốc 6', conversion_factor: 6, sell_price_override: 52000 },
      { barcode: '8934563100038', unit_name: 'thùng 24', conversion_factor: 24, sell_price_override: 205000 },
    ],
  },
  {
    id: 'p04', sku: 'MM-0004', barcode: '8934563100043', name: 'Trứng gà ta (lốc 10 quả)', unit: 'lốc',
    costPrice: 26000, sellPrice: 32000, stock: 15, minStock: 10, location: 'Kệ', category: 'Sữa & Trứng', image: img('31458842'),
    batches: [
      { id: 'b04-1', batch_code: 'LO-TG-2312', product_id: 'p04', expiry_date: '2026-12-23', qty_on_hand: 5, discount_percent_override: 15 },
      { id: 'b04-2', batch_code: 'LO-TG-0127', product_id: 'p04', expiry_date: '2027-01-05', qty_on_hand: 10 },
    ],
  },
  {
    id: 'p05', sku: 'MM-0005', barcode: '8934563100050', name: 'Sữa chua nếp cẩm Vinamilk', unit: 'hộp',
    costPrice: 6000, sellPrice: 7500, stock: 60, minStock: 20, location: 'Kệ', category: 'Sữa & Trứng', image: img('7451957'),
    batches: [
      { id: 'b05-1', batch_code: 'LO-SC-2412', product_id: 'p05', expiry_date: '2026-12-24', qty_on_hand: 16, discount_percent_override: 25 },
      { id: 'b05-2', batch_code: 'LO-SC-0127', product_id: 'p05', expiry_date: '2027-01-12', qty_on_hand: 44 },
    ],
  },
  { id: 'p06', sku: 'MM-0006', barcode: '8934563100067', name: 'Nước mắm Nam Ngư 500ml', unit: 'chai', costPrice: 19200, sellPrice: 24000, stock: 9, minStock: 15, location: 'Kệ', category: 'Gia vị', image: img('40280677') },
  { id: 'p07', sku: 'MM-0007', barcode: '8934563100074', name: 'Bánh Chocopie hộp 12', unit: 'hộp', costPrice: 44000, sellPrice: 55000, stock: 36, minStock: 12, location: 'Kho', category: 'Bánh kẹo', image: img('15225307') },
  { id: 'p08', sku: 'MM-0008', barcode: '8934563100081', name: 'Dầu ăn Tường An 1L', unit: 'chai', costPrice: 34000, sellPrice: 42000, stock: 5, minStock: 15, location: 'Kệ', category: 'Gia vị', image: img('6937407') },
  { id: 'p09', sku: 'MM-0009', barcode: '8934563100098', name: 'Kem đánh răng P/S 180g', unit: 'tuýp', costPrice: 22000, sellPrice: 28000, stock: 48, minStock: 10, location: 'Kho', category: 'Gia dụng', image: img('5217889') },
  {
    id: 'p10', sku: 'MM-0010', barcode: '8934563100104', name: 'Nước suối Aquafina 500ml', unit: 'chai',
    costPrice: 3800, sellPrice: 5000, stock: 180, minStock: 60, location: 'Kho', category: 'Đồ uống', image: img('5860659'),
    product_barcodes: [
      { barcode: '8934563100104', unit_name: 'chai', conversion_factor: 1 },
      { barcode: '8934563100105', unit_name: 'lốc 6', conversion_factor: 6, sell_price_override: 28000 },
      { barcode: '8934563100106', unit_name: 'thùng 24', conversion_factor: 24, sell_price_override: 108000 },
    ],
  },
  { id: 'p11', sku: 'MM-0011', barcode: '8934563100111', name: 'Xà phòng Lifebuoy 80g', unit: 'viên', costPrice: 10500, sellPrice: 13500, stock: 3, minStock: 15, location: 'Kho', category: 'Gia dụng', image: img('10566513') },
  {
    id: 'p12', sku: 'MM-0012', barcode: '8934563100128', name: 'Cà phê sữa G7 3in1', unit: 'gói',
    costPrice: 6300, sellPrice: 8000, stock: 95, minStock: 30, location: 'Kệ', category: 'Đồ uống', image: img('31763559'),
    product_barcodes: [
      { barcode: '8934563100128', unit_name: 'gói', conversion_factor: 1 },
      { barcode: '8934563100129', unit_name: 'hộp 18', conversion_factor: 18, sell_price_override: 135000 },
    ],
  },
  {
    id: 'p13', sku: 'MM-0013', barcode: '8934563100135', name: 'Bánh quy Danish hộp thiếc', unit: 'hộp',
    costPrice: 100000, sellPrice: 125000, stock: 18, minStock: 8, location: 'Kho', category: 'Bánh kẹo', image: img('5878306'),
    batches: [
      { id: 'b13-1', batch_code: 'LO-DN-2612', product_id: 'p13', expiry_date: '2026-12-26', qty_on_hand: 6, discount_percent_override: 20 },
      { id: 'b13-2', batch_code: 'LO-DN-0627', product_id: 'p13', expiry_date: '2027-06-30', qty_on_hand: 12 },
    ],
  },
  { id: 'p14', sku: 'MM-0014', barcode: '8934563100142', name: 'Bánh Oreo 137g', unit: 'gói', costPrice: 9000, sellPrice: 11500, stock: 72, minStock: 25, location: 'Kệ', category: 'Bánh kẹo', image: img('28942361') },
  { id: 'p15', sku: 'MM-0015', barcode: '8934563100159', name: 'Nước tương Nam Dương 500ml', unit: 'chai', costPrice: 14800, sellPrice: 18500, stock: 40, minStock: 15, location: 'Kho', category: 'Gia vị', image: img('29021368') },
  { id: 'p16', sku: 'MM-0016', barcode: '8934563100166', name: 'Nước rửa chén Sunlight 800g', unit: 'chai', costPrice: 30500, sellPrice: 38000, stock: 26, minStock: 10, location: 'Kho', category: 'Gia dụng', image: img('5217887') },
  { id: 'p17', sku: 'MM-0017', barcode: '8934563100173', name: 'Rau muống sạch 300g', unit: 'bó', costPrice: 6500, sellPrice: 9000, stock: 34, minStock: 15, location: 'Kệ', category: 'Tươi sống', image: img('33214226') },
  { id: 'p18', sku: 'MM-0018', barcode: '8934563100180', name: 'Cà chua Đà Lạt 500g', unit: 'túi', costPrice: 11500, sellPrice: 16000, stock: 0, minStock: 15, location: 'Kệ', category: 'Tươi sống', image: img('37321079') },
  /* Quick-key (PLU) & weighable items without standard barcode */
  {
    id: 'p19', sku: 'PLU01', barcode: 'PLU01', name: 'Quẩy nóng', unit: 'cái',
    costPrice: 3000, sellPrice: 5000, stock: 80, minStock: 15, location: 'Kệ', category: 'Bánh kẹo', image: img('2135'),
    is_pos_quick_key: true, quick_key_order: 1, is_weighable: false,
  },
  {
    id: 'p20', sku: 'PLU02', barcode: 'PLU02', name: 'Thịt ba rọi heo', unit: 'lạng',
    costPrice: 11000, sellPrice: 14500, stock: 48.5, minStock: 10, location: 'Kệ', category: 'Tươi sống', image: img('618775'),
    is_pos_quick_key: true, quick_key_order: 2, is_weighable: true,
    batches: [
      { id: 'b20-1', batch_code: 'LO-BR-2112', product_id: 'p20', expiry_date: '2026-12-21', qty_on_hand: 12.5, discount_percent_override: 20 },
      { id: 'b20-2', batch_code: 'LO-BR-2312', product_id: 'p20', expiry_date: '2026-12-23', qty_on_hand: 36 },
    ],
  },
  {
    id: 'p21', sku: 'PLU03', barcode: 'PLU03', name: 'Rau cải ngọt tươi', unit: 'lạng',
    costPrice: 2200, sellPrice: 3500, stock: 32, minStock: 8, location: 'Kệ', category: 'Tươi sống', image: img('33214226'),
    is_pos_quick_key: true, quick_key_order: 3, is_weighable: true,
  },
  {
    id: 'p22', sku: 'PLU04', barcode: 'PLU04', name: 'Túi đá viên sạch 2kg', unit: 'túi',
    costPrice: 6000, sellPrice: 10000, stock: 40, minStock: 10, location: 'Kệ', category: 'Đồ uống', image: img('5860659'),
    is_pos_quick_key: true, quick_key_order: 4, is_weighable: false,
  },
  {
    id: 'p23', sku: 'PLU05', barcode: 'PLU05', name: 'Bánh mì nóng', unit: 'ổ',
    costPrice: 2500, sellPrice: 4000, stock: 50, minStock: 10, location: 'Kệ', category: 'Bánh kẹo', image: img('1775043'),
    is_pos_quick_key: true, quick_key_order: 5, is_weighable: false,
  },
  {
    id: 'p24', sku: 'PLU06', barcode: 'PLU06', name: 'Nho xanh không hạt', unit: 'lạng',
    costPrice: 13500, sellPrice: 18000, stock: 26.5, minStock: 5, location: 'Kệ', category: 'Tươi sống', image: img('708777'),
    is_pos_quick_key: true, quick_key_order: 6, is_weighable: true,
    batches: [
      { id: 'b24-1', batch_code: 'LO-NX-2212', product_id: 'p24', expiry_date: '2026-12-22', qty_on_hand: 6.5, discount_percent_override: 35 },
      { id: 'b24-2', batch_code: 'LO-NX-2812', product_id: 'p24', expiry_date: '2026-12-28', qty_on_hand: 20 },
    ],
  },
];

/* ---------- Customers ---------- */

export type Tier = 'Thân thiết' | 'Bạc' | 'Vàng' | 'Kim cương';
export const CUSTOMER_TIERS: readonly Tier[] = ['Thân thiết', 'Bạc', 'Vàng', 'Kim cương'];

export const WALKIN_ID = 'WALKIN';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  points: number;
  totalSpent: number;
  orders: number;
  lastPurchase: string;
  debt: number;
  credit_limit: number;
  tier: Tier;
}

export const WALK_IN_CUSTOMER: Customer = {
  id: WALKIN_ID,
  name: 'Khách lẻ',
  phone: '—',
  points: 0,
  totalSpent: 0,
  orders: 0,
  lastPurchase: '—',
  debt: 0,
  credit_limit: 0,
  tier: 'Thân thiết',
};

export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'KH-0121', name: 'Lê Thị Hồng', phone: '0903 552 118', points: 1240, totalSpent: 8420000, orders: 46, lastPurchase: '18/12/2026', debt: 0, credit_limit: 2000000, tier: 'Vàng' },
  { id: 'KH-0122', name: 'Phạm Văn Tùng', phone: '0918 774 305', points: 860, totalSpent: 5230000, orders: 31, lastPurchase: '18/12/2026', debt: 0, credit_limit: 1500000, tier: 'Bạc' },
  { id: 'KH-0123', name: 'Vũ Ngọc Lan', phone: '0977 213 649', points: 540, totalSpent: 3180000, orders: 22, lastPurchase: '18/12/2026', debt: 0, credit_limit: 1000000, tier: 'Bạc' },
  { id: 'KH-0124', name: 'Đặng Minh Quân', phone: '0905 990 127', points: 210, totalSpent: 1240000, orders: 11, lastPurchase: '18/12/2026', debt: 145000, credit_limit: 500000, tier: 'Thân thiết' },
  { id: 'KH-0125', name: 'Trần Quốc Bảo', phone: '0934 448 902', points: 95, totalSpent: 560000, orders: 6, lastPurchase: '17/12/2026', debt: 0, credit_limit: 300000, tier: 'Thân thiết' },
  { id: 'KH-0126', name: 'Ngô Thanh Hà', phone: '0987 651 240', points: 1580, totalSpent: 11200000, orders: 58, lastPurchase: '19/12/2026', debt: 0, credit_limit: 5000000, tier: 'Kim cương' },
  { id: 'KH-0127', name: 'Bùi Anh Khoa', phone: '0922 330 518', points: 320, totalSpent: 1890000, orders: 14, lastPurchase: '15/12/2026', debt: 0, credit_limit: 800000, tier: 'Bạc' },
  { id: 'KH-0128', name: 'Hoàng Mỹ Dung', phone: '0901 845 773', points: 60, totalSpent: 340000, orders: 3, lastPurchase: '19/12/2026', debt: 0, credit_limit: 0, tier: 'Thân thiết' },
];

/* ---------- Orders ---------- */

export type OrderStatus =
  | 'Hoàn tất'
  | 'Đang xử lý'
  | 'Chờ thanh toán'
  | 'Chờ duyệt hủy'
  | 'Đã hủy'
  | 'Hoàn tiền';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'Hoàn tất',
  'Đang xử lý',
  'Chờ thanh toán',
  'Chờ duyệt hủy',
  'Đã hủy',
  'Hoàn tiền',
];

export type OrderChannel = 'POS' | 'Đặt trước';
export type PaymentMethod = 'Tiền mặt' | 'Chuyển khoản/QR' | 'Thẻ' | 'Ví điện tử' | 'Ghi nợ';

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Tiền mặt',
  'Chuyển khoản/QR',
  'Thẻ',
  'Ví điện tử',
  'Ghi nợ',
];

export interface OrderItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  unit_name?: string;
  conversion_factor?: number;
  batch_id?: string;
  batch_code?: string;
  discount_percent_override?: number;
  discount?: number;
  note?: string;
}

export interface OrderPaymentRecord {
  time: string;
  method: PaymentMethod;
  amount: number;
  note: string;
  transaction_ref?: string;
}

export interface AuditEntry {
  time: string;
  actor: string;
  action: string;
}

export interface Order {
  id: string;
  date: string;
  time: string;
  customerId: string;
  customerName: string;
  phone: string;
  staffId: string;
  staffName: string;
  channel: OrderChannel;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  pointsUsed: number;
  pointsEarned: number;
  total: number;
  payment: PaymentMethod;
  status: OrderStatus;
  payments: OrderPaymentRecord[];
  auditLog: AuditEntry[];
}

function seedOrder(
  id: string,
  date: string,
  time: string,
  customerId: string,
  customerName: string,
  phone: string,
  staff: User,
  channel: OrderChannel,
  items: { productId: string; qty: number }[],
  payment: PaymentMethod,
  status: OrderStatus,
  discount: number,
  pointsUsed: number,
  payments: OrderPaymentRecord[],
  auditLog: AuditEntry[],
): Order {
  const byId = (pid: string) => MOCK_PRODUCTS.find((p) => p.id === pid)!;
  const orderItems: OrderItem[] = items.map(({ productId, qty }) => {
    const p = byId(productId);
    return { productId, name: p.name, qty, price: p.sellPrice };
  });
  const subtotal = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
  const total = Math.max(0, subtotal - discount - pointsUsed);
  const pointsEarned =
    customerId !== WALKIN_ID && status === 'Hoàn tất' ? Math.floor(total / 10000) : 0;
  return {
    id,
    date,
    time,
    customerId,
    customerName,
    phone,
    staffId: staff.id,
    staffName: staff.name,
    channel,
    items: orderItems,
    subtotal,
    discount,
    pointsUsed,
    pointsEarned,
    total,
    payment,
    status,
    payments,
    auditLog,
  };
}

export const MOCK_ORDERS: Order[] = [
  seedOrder(
    'HD-2412-0382', '18/12/2026', '18:42', 'KH-0121', 'Lê Thị Hồng', '0903 552 118', MOCK_USERS[1], 'POS',
    [{ productId: 'p01', qty: 4 }, { productId: 'p07', qty: 1 }, { productId: 'p10', qty: 6 }, { productId: 'p14', qty: 3 }],
    'Tiền mặt', 'Hoàn tất', 0, 0,
    [{ time: '18:42', method: 'Tiền mặt', amount: 145500, note: 'Khách đưa 200.000đ — thối 54.500đ' }],
    [
      { time: '18:39', actor: 'Trần Thị Mai', action: 'Tạo đơn tại quầy POS' },
      { time: '18:42', actor: 'Trần Thị Mai', action: 'Thanh toán tiền mặt — in hóa đơn' },
      { time: '18:43', actor: 'Hệ thống', action: 'Đơn hoàn tất, đóng ca ghi nhận' },
    ],
  ),
  seedOrder(
    'HD-2412-0381', '18/12/2026', '18:15', WALKIN_ID, 'Khách lẻ', '—', MOCK_USERS[1], 'POS',
    [{ productId: 'p02', qty: 3 }, { productId: 'p03', qty: 2 }],
    'Chuyển khoản/QR', 'Hoàn tất', 0, 0,
    [{ time: '18:16', method: 'Chuyển khoản/QR', amount: 31500, note: 'VietQR — Vietcombank, mã GD 882131' }],
    [
      { time: '18:14', actor: 'Trần Thị Mai', action: 'Tạo đơn tại quầy POS' },
      { time: '18:16', actor: 'Hệ thống', action: 'Xác nhận chuyển khoản 31.500đ' },
      { time: '18:16', actor: 'Trần Thị Mai', action: 'Đơn hoàn tất' },
    ],
  ),
  seedOrder(
    'HD-2412-0380', '18/12/2026', '17:58', 'KH-0122', 'Phạm Văn Tùng', '0918 774 305', MOCK_USERS[1], 'Đặt trước',
    [{ productId: 'p05', qty: 2 }, { productId: 'p08', qty: 2 }, { productId: 'p06', qty: 3 }, { productId: 'p15', qty: 2 }, { productId: 'p12', qty: 5 }],
    'Ví điện tử', 'Hoàn tất', 10000, 20000,
    [{ time: '17:58', method: 'Ví điện tử', amount: 218000, note: 'MoMo — đã trừ điểm ưu đãi' }],
    [
      { time: '17:20', actor: 'Phạm Văn Tùng', action: 'Đặt trước qua app — chờ nhận tại cửa hàng' },
      { time: '17:52', actor: 'Trần Thị Mai', action: 'Xác nhận đủ hàng, chuẩn bị xong' },
      { time: '17:58', actor: 'Trần Thị Mai', action: 'Khách nhận hàng, thanh toán MoMo' },
    ],
  ),
  seedOrder(
    'HD-2412-0379', '18/12/2026', '17:31', WALKIN_ID, 'Khách lẻ', '—', MOCK_USERS[1], 'POS',
    [{ productId: 'p09', qty: 1 }, { productId: 'p11', qty: 1 }],
    'Tiền mặt', 'Đã hủy', 0, 0, [],
    [
      { time: '17:28', actor: 'Trần Thị Mai', action: 'Tạo đơn tại quầy POS' },
      { time: '17:31', actor: 'Trần Thị Mai', action: 'Khách từ chối mua — hủy đơn (lý do: đổi ý)' },
      { time: '17:31', actor: 'Nguyễn Văn Hùng', action: 'Quản lý duyệt hủy đơn' },
    ],
  ),
  seedOrder(
    'HD-2412-0378', '18/12/2026', '17:04', 'KH-0123', 'Vũ Ngọc Lan', '0977 213 649', MOCK_USERS[1], 'POS',
    [{ productId: 'p04', qty: 2 }, { productId: 'p05', qty: 4 }, { productId: 'p17', qty: 3 }, { productId: 'p18', qty: 2 }, { productId: 'p13', qty: 1 }, { productId: 'p16', qty: 1 }],
    'Chuyển khoản/QR', 'Hoàn tiền', 0, 0,
    [
      { time: '17:05', method: 'Chuyển khoản/QR', amount: 316000, note: 'VietQR — MB Bank, mã GD 771204' },
      { time: '19:10', method: 'Chuyển khoản/QR', amount: -316000, note: 'Hoàn tiền toàn bộ — sai hạn sử dụng' },
    ],
    [
      { time: '16:58', actor: 'Trần Thị Mai', action: 'Tạo đơn tại quầy POS' },
      { time: '17:05', actor: 'Trần Thị Mai', action: 'Thanh toán chuyển khoản — in hóa đơn' },
      { time: '19:05', actor: 'Vũ Ngọc Lan', action: 'Yêu cầu trả hàng: phát hiện sai hạn sử dụng' },
      { time: '19:10', actor: 'Nguyễn Văn Hùng', action: 'Duyệt hoàn tiền 316.000đ' },
    ],
  ),
  seedOrder(
    'HD-2412-0377', '18/12/2026', '16:47', 'KH-0124', 'Đặng Minh Quân', '0905 990 127', MOCK_USERS[1], 'Đặt trước',
    [{ productId: 'p12', qty: 4 }, { productId: 'p14', qty: 2 }, { productId: 'p10', qty: 4 }],
    'Thẻ', 'Đang xử lý', 0, 0, [],
    [
      { time: '16:40', actor: 'Đặng Minh Quân', action: 'Đặt trước qua app' },
      { time: '16:47', actor: 'Trần Thị Mai', action: 'Nhận đơn, đang chuẩn bị hàng' },
    ],
  ),
  seedOrder(
    'HD-2412-0376', '18/12/2026', '16:02', WALKIN_ID, 'Khách lẻ', '—', MOCK_USERS[1], 'POS',
    [{ productId: 'p01', qty: 2 }, { productId: 'p02', qty: 5 }],
    'Tiền mặt', 'Chờ thanh toán', 0, 0, [],
    [{ time: '16:00', actor: 'Trần Thị Mai', action: 'Tạo đơn — lưu tạm chờ thanh toán' }],
  ),
  seedOrder(
    'HD-2412-0375', '17/12/2026', '19:22', 'KH-0125', 'Trần Quốc Bảo', '0934 448 902', MOCK_USERS[1], 'POS',
    [{ productId: 'p07', qty: 2 }, { productId: 'p03', qty: 4 }, { productId: 'p09', qty: 1 }],
    'Ví điện tử', 'Hoàn tất', 0, 0,
    [{ time: '19:22', method: 'Ví điện tử', amount: 174000, note: 'ZaloPay — mã GD 553018' }],
    [
      { time: '19:15', actor: 'Trần Thị Mai', action: 'Tạo đơn tại quầy POS' },
      { time: '19:22', actor: 'Trần Thị Mai', action: 'Thanh toán ZaloPay — in hóa đơn' },
    ],
  ),
];

/* ---------- Stock movements ---------- */

export type MovementType = 'Nhập hàng' | 'Xuất hủy' | 'Điều chỉnh';
export const MOVEMENT_TYPES: readonly MovementType[] = ['Nhập hàng', 'Xuất hủy', 'Điều chỉnh'];

export interface StockMovementLine {
  productId: string;
  name: string;
  qty: number;
  unitCost: number;
  unitSell?: number;
}

export interface StockMovement {
  id: string;
  date: string;
  type: MovementType;
  supplier: string;
  note?: string;
  lines?: StockMovementLine[];
  itemCount: number;
  total: number;
  status: 'Nháp' | 'Hoàn tất';
  createdBy: string;
}

export const MOCK_MOVEMENTS: StockMovement[] = [
  { id: 'PN-0071', date: '19/12/2026', type: 'Nhập hàng', supplier: 'Công ty TNHH Vinamilk', itemCount: 8, total: 24800000, status: 'Hoàn tất', createdBy: 'Nguyễn Văn Hùng' },
  { id: 'PN-0070', date: '18/12/2026', type: 'Nhập hàng', supplier: 'Cty CP Bánh kẹo Kinh Đô', itemCount: 5, total: 12400000, status: 'Hoàn tất', createdBy: 'Trần Thị Mai' },
  { id: 'PX-0012', date: '18/12/2026', type: 'Xuất hủy', supplier: '—', note: 'Hàng hết hạn sử dụng trên kệ', itemCount: 2, total: -22000, status: 'Hoàn tất', createdBy: 'Nguyễn Văn Hùng' },
  { id: 'PN-0069', date: '17/12/2026', type: 'Nhập hàng', supplier: 'Đại lý Sabeco Q.3', itemCount: 12, total: 18900000, status: 'Hoàn tất', createdBy: 'Trần Thị Mai' },
  { id: 'DC-0008', date: '17/12/2026', type: 'Điều chỉnh', supplier: '—', note: 'Cân bằng sau kiểm kê định kỳ', itemCount: 3, total: -15500, status: 'Hoàn tất', createdBy: 'Nguyễn Văn Hùng' },
  { id: 'PN-0072', date: '19/12/2026', type: 'Nhập hàng', supplier: 'Công ty TNHH Unilever VN', itemCount: 6, total: 9800000, status: 'Nháp', createdBy: 'Trần Thị Mai' },
];

/* ---------- Stocktakes ---------- */

export interface StocktakeLine {
  productId: string;
  sku: string;
  name: string;
  unit: string;
  system: number;
  actual: number;
}

export interface StocktakeSession {
  id: string;
  date: string;
  scope: string;
  lines: StocktakeLine[];
  status: 'Đang đếm' | 'Đã chốt';
  createdBy: string;
}

export const MOCK_STOCKTAKES: StocktakeSession[] = [
  {
    id: 'KK-0031',
    date: '18/12/2026',
    scope: 'Kệ trước — Đồ uống & Sữa',
    status: 'Đang đếm',
    createdBy: 'Trần Thị Mai',
    lines: [
      { productId: 'p01', sku: 'MM-0001', name: 'Sữa tươi Vinamilk 180ml', unit: 'hộp', system: 120, actual: 118 },
      { productId: 'p03', sku: 'MM-0003', name: 'Coca-Cola 330ml', unit: 'lon', system: 84, actual: 84 },
      { productId: 'p12', sku: 'MM-0012', name: 'Cà phê sữa G7 3in1', unit: 'gói', system: 95, actual: 91 },
      { productId: 'p05', sku: 'MM-0005', name: 'Sữa chua nếp cẩm Vinamilk', unit: 'hộp', system: 60, actual: 60 },
    ],
  },
  {
    id: 'KK-0030',
    date: '10/12/2026',
    scope: 'Kho sau — Toàn bộ kho',
    status: 'Đã chốt',
    createdBy: 'Nguyễn Văn Hùng',
    lines: [
      { productId: 'p10', sku: 'MM-0010', name: 'Nước suối Aquafina 500ml', unit: 'chai', system: 180, actual: 180 },
      { productId: 'p02', sku: 'MM-0002', name: 'Mì Hảo Hảo tôm chua cay', unit: 'gói', system: 240, actual: 243 },
      { productId: 'p09', sku: 'MM-0009', name: 'Kem đánh răng P/S 180g', unit: 'tuýp', system: 48, actual: 47 },
    ],
  },
  {
    id: 'KK-0029',
    date: '02/12/2026',
    scope: 'Kệ trước — Gia vị & Bánh kẹo',
    status: 'Đã chốt',
    createdBy: 'Trần Thị Mai',
    lines: [
      { productId: 'p14', sku: 'MM-0014', name: 'Bánh Oreo 137g', unit: 'gói', system: 72, actual: 72 },
      { productId: 'p08', sku: 'MM-0008', name: 'Dầu ăn Tường An 1L', unit: 'chai', system: 5, actual: 5 },
    ],
  },
];

/* ---------- Settings ---------- */

export type RoundMode = 'none' | '100' | '500' | '1000';
export type PaperSize = 'K80' | 'K58';

export interface StoreSettings {
  name: string;
  address: string;
  phone: string;
  taxId: string;
  logo: string | null;
  openTime: string;
  closeTime: string;
  vatEnabled: boolean;
  vatRate: number;
  rounding: RoundMode;
  maxDiscountSale: number;
  pointRate: number;
  tierSilver: number;
  tierGold: number;
  tierDiamond: number;
  invoiceHeader: string;
  invoiceFooter: string;
  paperSize: PaperSize;
  printerName: string;
  scannerEnabled: boolean;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  name: 'MiniMart Hoa Sen',
  address: '12 Nguyễn Huệ, P. Bến Nghé, Q.1, TP.HCM',
  phone: '028 3822 1100',
  taxId: '031245890023',
  logo: null,
  openTime: '07:00',
  closeTime: '22:00',
  vatEnabled: true,
  vatRate: 8,
  rounding: '1000',
  maxDiscountSale: 5,
  pointRate: 10000,
  tierSilver: 3000000,
  tierGold: 8000000,
  tierDiamond: 20000000,
  invoiceHeader: 'HÓA ĐƠN BÁN HÀNG',
  invoiceFooter: 'Cảm ơn quý khách — hẹn gặp lại!',
  paperSize: 'K80',
  printerName: 'Xprinter XP-N160L (USB)',
  scannerEnabled: true,
};

export const ROUND_LABELS: Record<RoundMode, string> = {
  none: 'Không làm tròn',
  '100': 'Về 100đ gần nhất',
  '500': 'Về 500đ gần nhất',
  '1000': 'Về 1.000đ gần nhất',
};

/* ---------- Permission matrix ---------- */

export interface PermissionItem {
  label: string;
  sale: boolean;
  admin: boolean;
}

export const PERMISSION_MATRIX: PermissionItem[] = [
  { label: 'Bán hàng & thanh toán (POS)', sale: true, admin: true },
  { label: 'Xem & in đơn hàng', sale: true, admin: true },
  { label: 'Hủy / hoàn tiền đơn', sale: false, admin: true },
  { label: 'Dashboard & báo cáo', sale: false, admin: true },
  { label: 'Quản lý kho & kiểm kê', sale: false, admin: true },
  { label: 'Quản lý khách hàng & điểm', sale: false, admin: true },
  { label: 'Thiết lập cửa hàng', sale: false, admin: true },
];

/* ---------- Dashboard analytics data ---------- */

export type Timeframe = 'today' | '7d' | '30d' | 'custom';

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  today: 'Hôm nay',
  '7d': '7 ngày',
  '30d': '30 ngày',
  custom: 'Tùy chỉnh',
};

export interface SeriesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface PaymentSlice {
  method: string;
  amount: number;
  color: string;
}

export interface TopProduct {
  name: string;
  sku: string;
  qty: number;
  revenue: number;
}

export interface StaffPerformance {
  name: string;
  role: string;
  orders: number;
  revenue: number;
}

export interface ExpiringItem {
  name: string;
  sku: string;
  expiry: string;
  daysLeft: number;
  stock: number;
}

export interface BranchOption {
  id: string;
  label: string;
  factor: number;
}

export interface DashboardData {
  series: SeriesPoint[];
  labelEvery: number;
  deltas: { revenue: number; profit: number; orders: number; aov: number };
  payments: PaymentSlice[];
  topProducts: TopProduct[];
  staff: StaffPerformance[];
  expiringItems: ExpiringItem[];
  recentOrders: Order[];
}

export const BRANCHES: BranchOption[] = [
  { id: 'all', label: 'Tất cả chi nhánh', factor: 1 },
  { id: 'q1', label: 'Chi nhánh Q.1 (gốc)', factor: 0.55 },
  { id: 'q3', label: 'Chi nhánh Q.3', factor: 0.25 },
  { id: 'binhthanh', label: 'Chi nhánh Bình Thạnh', factor: 0.2 },
];

export const EXPIRING_ITEMS: ExpiringItem[] = [
  { name: 'Sữa tươi Vinamilk 180ml', sku: 'MM-0001', expiry: '21/12/2026', daysLeft: 2, stock: 96 },
  { name: 'Bánh quy Danish hộp thiếc', sku: 'MM-0013', expiry: '26/12/2026', daysLeft: 7, stock: 18 },
  { name: 'Sữa chua nếp cẩm Vinamilk', sku: 'MM-0005', expiry: '24/12/2026', daysLeft: 5, stock: 44 },
];

const pt = (label: string, revenue: number, orders: number): SeriesPoint => ({ label, revenue, orders });

export const DASHBOARD_SERIES: Record<Timeframe, { series: SeriesPoint[]; labelEvery: number; topScale: number; deltas: DashboardData['deltas'] }> = {
  today: {
    labelEvery: 1,
    topScale: 0.18,
    deltas: { revenue: 12.4, profit: 9.8, orders: 6.2, aov: 5.9 },
    series: [
      pt('08h', 265000, 6), pt('09h', 340000, 8), pt('10h', 445000, 11), pt('11h', 610000, 15),
      pt('12h', 380000, 9), pt('13h', 295000, 7), pt('14h', 330000, 8), pt('15h', 415000, 10),
      pt('16h', 520000, 13), pt('17h', 665000, 16), pt('18h', 745000, 18), pt('19h', 580000, 14),
    ],
  },
  '7d': {
    labelEvery: 1,
    topScale: 1.1,
    deltas: { revenue: 8.1, profit: 6.5, orders: 3.4, aov: 4.3 },
    series: [
      pt('T2', 3150000, 78), pt('T3', 2870000, 71), pt('T4', 3420000, 84), pt('T5', 3680000, 91),
      pt('T6', 4520000, 108), pt('T7', 5340000, 126), pt('CN', 4980000, 117),
    ],
  },
  '30d': {
    labelEvery: 5,
    topScale: 4.6,
    deltas: { revenue: 15.7, profit: 12.2, orders: 9.6, aov: 5.5 },
    series: [
      pt('19/11', 2980000, 74), pt('20/11', 3120000, 77), pt('21/11', 2840000, 70), pt('22/11', 3310000, 82),
      pt('23/11', 3560000, 88), pt('24/11', 3020000, 75), pt('25/11', 3190000, 79), pt('26/11', 3480000, 86),
      pt('27/11', 3740000, 92), pt('28/11', 4010000, 98), pt('29/11', 3860000, 95), pt('30/11', 4230000, 104),
      pt('01/12', 4410000, 108), pt('02/12', 3970000, 97), pt('03/12', 3680000, 90), pt('04/12', 4120000, 101),
      pt('05/12', 4380000, 107), pt('06/12', 4760000, 116), pt('07/12', 5210000, 127), pt('08/12', 4890000, 119),
      pt('09/12', 4430000, 108), pt('10/12', 4650000, 113), pt('11/12', 4980000, 121), pt('12/12', 5340000, 129),
      pt('13/12', 5680000, 137), pt('14/12', 5420000, 131), pt('15/12', 4970000, 120), pt('16/12', 5210000, 126),
      pt('17/12', 5560000, 134), pt('18/12', 5190000, 125),
    ],
  },
  custom: {
    labelEvery: 4,
    topScale: 2.4,
    deltas: { revenue: 5.2, profit: 4.1, orders: 2.8, aov: 2.2 },
    series: [
      pt('01/12', 4410000, 108), pt('02/12', 3970000, 97), pt('03/12', 3680000, 90), pt('04/12', 4120000, 101),
      pt('05/12', 4380000, 107), pt('06/12', 4760000, 116), pt('07/12', 5210000, 127), pt('08/12', 4890000, 119),
      pt('09/12', 4430000, 108), pt('10/12', 4650000, 113), pt('11/12', 4980000, 121), pt('12/12', 5340000, 129),
      pt('13/12', 5680000, 137), pt('14/12', 5420000, 131), pt('15/12', 4970000, 120), pt('16/12', 5210000, 126),
      pt('17/12', 5560000, 134), pt('18/12', 5190000, 125),
    ],
  },
};

export const BASE_TOP_PRODUCTS: TopProduct[] = [
  { name: 'Mì Hảo Hảo tôm chua cay', sku: 'MM-0002', qty: 412, revenue: 1854000 },
  { name: 'Sữa tươi Vinamilk 180ml', sku: 'MM-0001', qty: 386, revenue: 2509000 },
  { name: 'Nước suối Aquafina 500ml', sku: 'MM-0010', qty: 354, revenue: 1770000 },
  { name: 'Coca-Cola 330ml', sku: 'MM-0003', qty: 298, revenue: 2682000 },
  { name: 'Bánh Oreo 137g', sku: 'MM-0014', qty: 241, revenue: 2771500 },
  { name: 'Cà phê sữa G7 3in1', sku: 'MM-0012', qty: 198, revenue: 1584000 },
  { name: 'Trứng gà ta (lốc 10 quả)', sku: 'MM-0004', qty: 154, revenue: 4928000 },
];

export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  'Tiền mặt': '#059669',
  'Chuyển khoản/QR': '#0284c7',
  'Ví điện tử': '#d97706',
  'Thẻ': '#64748b',
  'Ghi nợ': '#e11d48',
};

export const MOCK_STAFF_WEIGHTS: { userId: string; share: number }[] = [
  { userId: 'NV-02', share: 0.68 },
  { userId: 'NV-03', share: 0.24 },
  { userId: 'NV-01', share: 0.08 },
];
