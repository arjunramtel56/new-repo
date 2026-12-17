# All facilities of a billing system

Last updated: 17 December 2026. This is the full facility list for a Nepali
billing, POS and store product. The status column says what this project does
today. Status words: **Done**, **Partly**, **Open**.
**Done** means the screen or code works end to end. **Partly** means some of it
works and the note says what is missing. **Open** means it is not built.

## A. Sale and billing

| Facility | Status | Where |
| --- | --- | --- |
| Counter sale (POS) with barcode scan or search | Done | `/dashboard/pos` |
| Quantity, line discount and bill discount | Done | `/dashboard/invoices/new` |
| Tax invoice with PAN, address and contact | Done | invoice print |
| VAT 13% only when the business is VAT registered | Done | `lib/vat.ts` |
| VAT 0% and 5% rates per line | Done | invoice form, POS, `lib/vat.ts` |
| Price with VAT inside or VAT on top | Partly | store is inside, counter is on top |
| Payment by cash, card, bank, eSewa, Khalti, Fonepay, COD | Done | payment form, POS, store checkout |
| Cheque payment | Open | no |
| Split payment in one bill | Done | POS (cash and one digital method) |
| Udharo (credit) sale against a customer | Done | invoice page, POS |
| Customer PAN on a credit sale | Done | customer record |
| Hold and resume a bill | Open | no |
| Return and refund with credit note | Partly | `/dashboard/credit-notes`; amount and restock work, a part note lists all lines |
| Debit note | Open | no |
| Invoice cancel with reason and a cancelled list | Done | invoice page, `/dashboard/invoices?status=CANCELLED` |
| Issued invoice locked from edit and delete | Done | app guard and database trigger |
| Reprint marked "Copy of Original" | Done | print page `copy` switch |
| Store the print count | Done | `invoice.printCount`, print page |
| Bill in words | Done | print page |
| QR code on the bill | Open | Code 128 barcode only |
| Abbreviated tax invoice up to NPR 10,000 | Open | no |
| Digital-payment VAT discount (10% of VAT) | Done | POS, store checkout, invoice page, print, `lib/vat.ts` |
| HS code on a line | Open | no |
| Recurring invoice | Open | no |
| Quotation and proforma | Open | no |
| Delivery note and challan | Open | no |

## B. Items and stock

| Facility | Status | Where |
| --- | --- | --- |
| Product with SKU, price and cost | Done | `/dashboard/products` |
| Unit of measure | Open | no field on the product |
| Category | Done | `/dashboard/categories` |
| Sub-category | Partly | `parentId` column only; no screen to pick a parent |
| Product photo (one image URL) | Done | product form, store product page |
| Warranty note and return policy | Done | product form, store product page |
| Variants (size, colour) | Partly | table only, no screen |
| Low-stock level per product and a Low badge | Done | product form, `/dashboard/stock`, dashboard count |
| Stock movement ledger | Done | every change writes a `stock_movement` row; list of the latest 200 rows at `/dashboard/stock/movements` |
| Purchase entry and supplier bill | Done | `/dashboard/purchases` |
| Supplier record with PAN | Partly | created on a purchase with name and PAN; no supplier screen and balance is not tracked |
| Purchase return | Open | no |
| Batch and expiry date | Open | no |
| Serial or IMEI tracking | Open | no |
| Barcode label sheet (any paper) | Done | `/dashboard/products/labels` |
| Barcode on a label or bill from the SKU or bill number | Done | Code 128 (`components/billing/barcode.tsx`) |
| Price tiers (retail, wholesale, party) | Open | no |
| Scheme, bundle and free item | Open | no |
| Stock transfer between shops | Open | no |
| Stock adjustment (+ or -) | Done | `/dashboard/stock` |
| Stock adjustment with a written reason | Done | `/dashboard/stock` asks for a reason; it is saved on the movement row |
| Opening stock | Done | product form `Stock` field, `actions/product.ts` |

## C. People

| Facility | Status | Where |
| --- | --- | --- |
| Customer record with phone, email, PAN, address | Done | `/dashboard/customers` |
| Udharo ledger with running balance | Partly | customer statement shows the ledger; POS sales, invoice-page issues and recorded payments write rows; credit notes and returns do not |
| Printable customer statement | Done | `/dashboard/customers/[id]/statement` |
| Customer login and own order history | Open | no customer login or order list; an order opens from its own link |
| Supplier record | Done | purchases |
| Staff invite with a role | Done | `/dashboard/settings/team` |
| Roles: Super Admin, Owner and Staff | Done | `lib/tenant.ts`, `/admin` layout |
| Customer role in the member table | Partly | can be invited as `customer`; no customer area uses it yet |
| Per-screen permission for staff | Partly | owner/staff check on settings only, no per-screen switch |
| Staff activity log | Done | `/admin/audit` |
| Staff shift and cash drawer close | Open | no |
| SMS to a customer | Partly | helper in `lib/sms.ts` only; no screen or action sends SMS yet |
| Email bill to a customer | Open | no |
| WhatsApp bill | Open | no |

## D. Money and reports

| Facility | Status | Where |
| --- | --- | --- |
| Sales summary by month and payments by method | Done | `/dashboard/reports` |
| Day book (date-wise sales list) | Open | no |
| Sales by item, category and staff | Partly | top items by name only; no category or staff split |
| Purchase register | Done | purchases and VAT export |
| Expense entry with category and VAT | Done | `/dashboard/expenses` |
| Profit report with cost, expenses and margin | Done | `/dashboard/reports/profit` |
| VAT register export to Excel | Done | `/dashboard/reports/vat` |
| Annex 5 and Annex 6 formats | Open | no |
| VAT return helper (sales and purchase match) | Open | no |
| PDF export | Open | Excel only |
| XML export | Open | no |
| Backup button for an owner | Partly | scripts, not a screen |
| Payment collection list (who owes what) | Partly | invoice list shows balance per bill and dashboard shows the total due; no customer-wise list |
| Cash in hand and daily close | Open | no |
| Accounts receivable and payable ageing | Open | no |
| Full double-entry accounting | Open | not a goal of this app |
| Audit log with print | Partly | log screen only; no print or export |

## E. IRD and legal

| Facility | Status | Where |
| --- | --- | --- |
| Fiscal-year invoice numbering, one series | Done | `lib/numbering.ts` |
| Bikram Sambat and AD dates on screen and bill | Partly | bill shows BS and AD; screens show AD only, except the statement header and VAT export |
| IRD enlistment of the software | Open | outside the code |
| CBMS send for each invoice and credit note | Open | the big gap |
| CBMS test-server switch and sync status screen | Open | no |
| Store the IRD reply for each bill | Open | no |
| Server hosted in Nepal | Open | `Dockerfile` is ready; live host is not in Nepal |
| Data-store agreement filed with IRD | Open | outside the code |
| User manual in Nepali or English | Partly | English README and docs |
| Nepali screen language | Open | English only |
| 2FA for Owner and Super Admin | Open | table only |
| Password reset by email | Open | no |
| Rate limit on login, sign-up and orders | Done | `lib/rate-limit.ts` |
| Security headers in production | Done | `next.config.ts` |

## F. Online store

| Facility | Status | Where |
| --- | --- | --- |
| Shop page on a subdomain | Done | `proxy.ts` |
| Shop page on a custom domain | Partly | domain is saved and shown in settings; `proxy.ts` does not route it |
| Product list and product page | Done | `/store/[slug]` |
| Category browse and store search | Done | `/store/[slug]` category chips and search box (name, SKU or description) |
| Cart and checkout | Done | cart page |
| Delivery charge and free-delivery limit | Done | storefront settings, checkout; used when no active delivery zone matches |
| Delivery zones per district | Done | `/dashboard/settings/storefront` adds and deletes zones; checkout asks for the district and uses the matching zone charge and free-above limit |
| Coupon codes | Done | `/dashboard/coupons` |
| Reviews with approval | Done | `/dashboard/reviews` |
| Return request by the customer | Done | order page |
| Return handling by staff with restock | Done | `/dashboard/returns` |
| eSewa, Khalti, Fonepay, cash on delivery | Partly | keys needed |
| Order status page by order link | Done | order page |
| Same products and stock for counter and online | Done | shared tables; online orders do not create invoices |
| Website text, banners, menus and pages by Super Admin | Done | `/admin/website` |
| Product variant choice in the store | Open | no |
| Wishlist | Open | no |
| Courier and tracking number | Open | no |

## G. Platform

| Facility | Status | Where |
| --- | --- | --- |
| Many businesses on one install | Done | `businessId` on every business table |
| Plans with limits checked on the server | Done | `lib/rbac.ts`, server actions |
| Super Admin panel | Done | `/admin` |
| Docker self-host | Done (not built here) | `Dockerfile`, `docker-compose.yml` |
| Daily backup and tested restore | Partly | `scripts/backup.sh` and `scripts/restore.sh` exist; not run or tested here |
| Offline sale in the browser, sent later | Partly | IndexedDB queue in POS |
| Android or desktop till app | Open | no |
| Thermal 58 mm and 80 mm print | Done | print page |
| A5 print | Done | print page |
| Multi-shop switch for one owner | Partly | `switchBusiness` helper and multi-member login; no switch button |
| API for other software | Open | server actions only |
| Excel import of items and customers | Done | `/dashboard/import` reads .xlsx, .xls and .csv; bad rows stop the whole import, duplicates are skipped |
| Nepali and English switch | Open | no |

## The short list to make this sellable

1. CBMS connection with a queue and a sync screen.
2. Corrected reports.
3. Annex 6 formats, sales book, PDF export and a backup button.
4. Nepali labels.
5. Batch and expiry.
6. Android offline till.
7. Multi-shop switch and stock transfer.
