# Project memory

## Product intent & audience

- Vietnam Mini Mart POS & Management System — in-store staff tool for sales, orders, inventory, customers, and settings.
- Two roles: SALE (POS + order management only) and ADMIN (full access incl. dashboard, inventory, customers, settings); quick role switching from top bar for demos.
- All six sidebar routes implemented: Dashboard, Bán hàng (POS), Quản lý đơn hàng, Quản lý kho, Quản lý khách hàng, Thiết lập chung.

## Brand personality & voice

- Modern, crisp, professional retail tooling — trustworthy and operational, not decorative.
- Vietnamese UI copy; realistic grocery mock data (Vietnamese product names, 893-prefix EAN barcodes, MM-XXXX SKUs, VND formatting like `45.000đ`).

## Visual design & UX direction

- Light theme: slate/white surfaces, subtle borders, minimal shadows; semantic colors — emerald = primary POS/checkout actions, amber = warnings/low stock/pending, rose = cancellations/errors/debt/refunds. `tabular-nums` for price/quantity columns.
- App shell: left sidebar (240px desktop, icon-collapsed, mobile drawer), top bar with search, shift badge, role switcher, profile menu.
- POS pattern: 65/35 split — left product grid with emerald barcode/SKU quick input, category pills, stock badges; right sticky cart with held-order tabs (max 3), customer selector defaulting to "Khách lẻ", payment methods (Tiền mặt with change calc, Chuyển khoản/QR, Thẻ, Ví điện tử), thermal-print-styled receipt modal.
- Orders screen: KPI strip, multi-facet filter bar, CSV export (BOM-prefixed), slide-over detail drawer with audit timeline; refund/cancel requires written reason + typed confirmation; SALE-mode refund de-emphasized as "pending ADMIN approval".
- Dashboard: timeframe/branch toolbar, 4 KPI cards with SVG sparklines & delta chips, hand-rolled SVG charts (revenue area + profit line; payment-method donut), bottom grid (top sellers, low-stock/expiry alerts, recent orders, staff performance).
- Inventory ("Quản lý kho") — three sub-tabs:
  - Tồn kho: KPI cards, filters (search, category, stock status, Kho/Kệ), table with SKU/barcode, stock, min level, Giá vốn/Giá bán, quick-edit; Add/Edit product modal with live margin %.
  - Phiếu nhập/Xuất: movements table with type badges; create-slip modal with multi-row SKU entry and auto-calculated total; saving adjusts stock.
  - Kiểm kê: stocktake sessions; variance view (Tồn hệ thống vs editable Tồn thực tế); "Cân bằng kho" applies counts and closes; closed sessions read-only.
- Customers ("Quản lý khách hàng"): KPI strip (Tổng khách, Khách VIP/Thân thiết, Khách mới tháng này, Tổng điểm lưu hành); search by name/phone/customer code plus segment pills (Tất cả, Khách lẻ, Thân thiết, VIP, Có công nợ — debt customers get a rose badge). Table: Tên khách (+mã), SĐT, Hạng thành viên badge, Điểm, Tổng chi tiêu, Số đơn, Lần mua gần nhất, actions. Detail drawer: profile highlight cards, tier/order count/debt status, purchase history table linking real orders (points earned, status badges). Points adjustment modal: Cộng/Trừ requires amount + written reason, shows VND conversion estimate, blocks subtracting more than balance, updates table/KPIs/POS selector, toasts with reason. Customer create/edit modal (name, phone, tier) with validation; opened from drawer edit and "Thêm khách hàng" button.

## Decisions, constraints & rationale

- Vite + React + TypeScript; no router package (state-based routing); Lucide icons only; hand-rolled SVG charts — no extra UI/chart packages.
- All data in-memory; changes don't survive reloads. Eight mock orders back Orders screen; one refunded order with matching negative payment record for net-revenue KPI visibility.
- `MOCK_ORDERS` consumed by Dashboard, Orders, Inventory, and Customers (purchase history); shared types should be used when changing mock data.
- Customer points adjustments, membership tiers, and debt status live in shared customer mock data; POS customer selector and customer KPIs read the same state so changes propagate.
- Role passed down from App; SALE mode gates or visually marks destructive/refund actions. Sidebar role-filtered: SALE → 2 items; ADMIN → 6.
- Typecheck and production build verified passing.

## Open questions & assumptions

- Persistence: wiring to a database is the anticipated next step; dashboard/inventory/customers would go live then.
- Auth is demo-only role switching; real login requirements undefined (no credentials stored in memory).
- SALE-mode refund "pending approval" is mock — no approval queue/notifications yet.
- Shift badge logic is static mock; shift rules undefined.
- Dashboard profit margin, per-branch data, stock thresholds, and loyalty accrual rules (earn rate, tier thresholds) are mock.
- Customer debt tracking is a display flag only — no receivables workflow or repayment recording yet.
- Stock-in slips, adjustments, and stocktake balancing only mutate in-memory product stock; no supplier master data or movement history beyond demo records.