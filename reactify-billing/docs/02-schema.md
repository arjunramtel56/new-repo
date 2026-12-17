# Reactify Billing System — Database schema (Phase 1)

All tables are in PostgreSQL. All money is stored as integer **paisa** (100 paisa = 1 rupee).
All business tables have `businessId` and are filtered by it on the server.
Time is stored in UTC. Kathmandu time and Bikram Sambat dates are made in the display layer.

## Auth and roles (Better Auth)

| Table | Purpose |
| --- | --- |
| `user` | Login account. `role` = `user` or `super_admin`. `twoFactorEnabled` for 2FA. |
| `session` | Active logins, holds `activeOrganizationId` (the current business). |
| `account` | Password and provider records. |
| `verification` | Email and reset tokens. |
| `two_factor` | TOTP secret and backup codes for Owner and Admin. |
| `rate_limit` | Request counters for rate limiting. |

## Business and plans

| Table | Purpose |
| --- | --- |
| `organization` | A business (tenant). Holds business type, PAN, VAT flag, registration no, e-commerce listing no, grievance contact, plan and plan dates, `storeDomain` for a custom domain. |
| `member` | Links a user to a business with role `owner`, `staff` or `customer`. |
| `invitation` | Staff invite with token and expiry. |
| `plan` | Free and paid plans. Price (`pricePaisa`) and limits (businesses, staff, products, customers, invoices per month) are rows, editable by Super Admin. |
| `subscription` | Plan history per business: plan, status, amount, period end, payment reference. |
| `audit_log` | Who did what, on which business, when. |

## Catalog (shared by billing and store)

| Table | Purpose |
| --- | --- |
| `category` | Store categories, with optional parent for sub-categories. |
| `product` | SKU, price, cost, stock, low-stock level, warranty note, return terms, active flag. |
| `product_image` | Extra photos, ordered. |
| `product_variant` | Size, colour and so on. Each variant has its own SKU and stock. |
| `stock_movement` | Every stock change: purchase, sale, return, adjustment, credit note. |
| `customer` | Name, phone, email, PAN, address, optional login user. |

## Billing

| Table | Purpose |
| --- | --- |
| `invoice` | Number, status, VAT rate in basis points, subtotal, discount, VAT, digital payment VAT discount, total, paid, print count, cancel reason and cancel time. |
| `invoice_item` | Line: product, quantity, unit price, discount, tax rate (0, 5 or 13%), line total. |
| `payment` | Cash, COD, eSewa, Khalti, Fonepay, bank or card. Links to an invoice or an order. |
| `credit_note` | Return or correction against an issued invoice, with reason and restock flag. |
| `credit_note_item` | Lines of the credit note. |
| `customer_ledger_entry` | Credit ledger: sale, payment, credit note, adjustment, with running balance. |
| `document_counter` | Last number per business, document type and fiscal year (2083-2084). |
| `supplier` | Purchase contact, PAN, opening balance. |
| `purchase` | Supplier bill: number, date, subtotal, VAT, total, paid, status. |
| `purchase_item` | Lines of the purchase. |
| `expense` | Category, amount, VAT, date, payment method, receipt. |

Guard: database triggers `invoice_lock` and `invoice_item_lock` block UPDATE and DELETE
on an invoice that is no longer `DRAFT`. The rule holds even outside the app.

## E-commerce

| Table | Purpose |
| --- | --- |
| `order` | Online order: number, status, payment method, totals, shipping address. |
| `order_item` | Line with product and optional variant. |
| `coupon` | Code, percent or fixed value, minimum order, use limit, date window. |
| `review` | Rating, title, body, approval flag. Only approved reviews show. |
| `return_request` | Return or refund against an order or invoice, with status. |
| `return_item` | Lines of the return. |
| `store_config` | Storefront layout as JSON: `theme`, `sections`, `seo`. Edited from the dashboard. |
| `storefront` | Per business store settings: tagline, banner, default delivery charge, free-delivery limit, payment switches. |
| `delivery_zone` | Delivery area: name, districts, charge, free-delivery limit. |

Counter sales create invoices. Online orders create orders. Both take from the same
`product.stockQty` and both write `stock_movement`.

## Website content (Super Admin)

| Table | Purpose |
| --- | --- |
| `site_setting` | Key/value site text and config. |
| `banner` | Home banners with order and date window. |
| `menu` / `menu_item` | Header and footer menus, editable. |
| `page` | Editable pages with SEO fields. |

## Not in the schema (handled elsewhere)

- Bikram Sambat dates: converted from `issuedAt` in code.
- Print on A4 and A5 paper (any printer, via the browser print dialog) and on 58/80 mm
  thermal roll, plus "Copy of Original": print page and CSS.
- Excel export: server routes. PDF export: open.
- Nepali/English switch: open. Dates (BS and AD) and NPR amounts are already shown.
- Offline mode: browser queue, then sync to the same actions.
- Docker, backup and restore: deployment files, not tables.
