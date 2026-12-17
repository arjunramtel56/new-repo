# All facilities of a billing system

Last updated: 14 December 2026. This is the full facility list for a Nepali
billing, POS and store product. The status column says what this project does
today. Status words: **Done**, **Partly**, **Open**.

## A. Sale and billing

| Facility | Status | Where |
| --- | --- | --- |
| Counter sale (POS) with barcode scan or search | Done | `/dashboard/pos` |
| Quantity, line discount and bill discount | Done | `/dashboard/invoices/new` |
| Tax invoice with PAN, address and contact | Done | invoice print |
| VAT 13% only when the business is VAT registered | Done | `lib/nepal/vat.ts` |
| VAT 0% and 5% rates per line | Done | invoice form, POS, `lib/vat.ts` |
| Price with VAT inside or VAT on top | Partly | store is inside, counter is on top |
| Payment by cash, card, cheque, bank, eSewa, Khalti, Fonepay, COD | Done | payment form, POS |
| Split payment in one bill | Done | POS |
| Udharo (credit) sale against a customer | Done | ledger |
| Customer PAN on a credit sale | Done | customer record |
| Hold and resume a bill | Open | no |
| Return and refund with credit note | Done | `/dashboard/credit-notes` |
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
| Product with SKU, price, cost and unit | Done | `/dashboard/products` |
| Category and sub-category | Done | `/dashboard/categories` |
| Product photos | Done | product form |
| Warranty note and return policy | Done | product form, store page |
| Variants (size, colour) | Partly | table only, no screen |
| Low-stock level per product and a low-stock list | Done | `/dashboard/stock` |
| Stock movement ledger | Done | `stock_movement` |
| Purchase entry and supplier bill | Done | `/dashboard/purchases` |
| Supplier record with PAN and balance | Done | purchases |
| Purchase return | Open | no |
| Batch and expiry date | Open | no |
| Serial or IMEI tracking | Open | no |
| Barcode label printing on A4 | Done | `/dashboard/products/labels` |
| Barcode generation for a new item | Done | Code 128 |
| Price tiers (retail, wholesale, party) | Open | no |
| Scheme, bundle and free item | Open | no |
| Stock transfer between shops | Open | no |
| Stock count and adjustment with a reason | Done | `/dashboard/stock` |
| Opening stock | Done | stock page |

## C. People

| Facility | Status | Where |
| --- | --- | --- |
| Customer record with phone, email, PAN, address | Done | `/dashboard/customers` |
| Udharo ledger with running balance | Done | customer page |
| Printable customer statement | Done | `/dashboard/customers/[id]/statement` |
| Customer login and own order history | Done | store account |
| Supplier record | Done | purchases |
| Staff invite with a role | Done | `/dashboard/settings/team` |
| Roles: Super Admin, Owner, Staff, Customer | Done | `lib/rbac.ts` |
| Per-screen permission for staff | Partly | role only, no per-screen switch |
| Staff activity log | Done | `/admin/audit` |
| Staff shift and cash drawer close | Open | no |
| SMS to a customer | Partly | code and plan flag, keys needed |
| Email bill to a customer | Open | no |
| WhatsApp bill | Open | no |

## D. Money and reports

| Facility | Status | Where |
| --- | --- | --- |
| Day book and sales summary | Done | `/dashboard/reports` |
| Sales by item, category and staff | Partly | item and day |
| Purchase register | Done | purchases and VAT export |
| Expense entry with category and VAT | Done | `/dashboard/expenses` |
| Profit report with cost, expenses and margin | Done | `/dashboard/reports/profit` |
| VAT register export to Excel | Done | `/dashboard/reports/vat` |
| Annex 5 and Annex 6 formats | Open | no |
| VAT return helper (sales and purchase match) | Open | no |
| PDF export | Open | Excel only |
| XML export | Open | no |
| Backup button for an owner | Partly | scripts, not a screen |
| Payment collection list (who owes what) | Done | customers and ledger |
| Cash in hand and daily close | Open | no |
| Accounts receivable and payable ageing | Open | no |
| Full double-entry accounting | Open | not a goal of this app |
| Audit log with print | Done | `/admin/audit` |

## E. IRD and legal

| Facility | Status | Where |
| --- | --- | --- |
| Fiscal-year invoice numbering, one series | Done | `lib/numbering.ts` |
| Bikram Sambat and AD dates on screen and bill | Done | `lib/nepal/bs-date.ts` |
| IRD enlistment of the software | Open | outside the code |
| CBMS send for each invoice and credit note | Open | the big gap |
| CBMS test-server switch and sync status screen | Open | no |
| Store the IRD reply for each bill | Open | no |
| Server hosted in Nepal | Open | Docker file is ready |
| Data-store agreement filed with IRD | Open | outside the code |
| User manual in Nepali or English | Partly | English README and docs |
| Nepali screen language | Open | English only |
| 2FA for Owner and Super Admin | Open | table only |
| Password reset by email | Open | no |
| Rate limit on login, sign-up and orders | Done | `lib/rate-limit.ts` |
| Audit and security headers | Done | `next.config.ts` |

## F. Online store

| Facility | Status | Where |
| --- | --- | --- |
| Shop page on a subdomain or a custom domain | Done | `proxy.ts` |
| Category browse, search and product page | Done | `/store/[slug]` |
| Cart and checkout | Done | cart page |
| Delivery charge, free-delivery limit, delivery zones | Done | store settings |
| Coupon codes | Done | `/dashboard/coupons` |
| Reviews with approval | Done | `/dashboard/reviews` |
| Return request by the customer | Done | order page |
| Return handling by staff with restock | Done | `/dashboard/returns` |
| eSewa, Khalti, Fonepay, cash on delivery | Partly | keys needed |
| Order status tracking by the customer | Done | order page |
| Same stock and invoices for counter and online | Done | shared tables |
| Website text, banners, menus and pages by Super Admin | Done | `/admin/website` |
| Product variant choice in the store | Open | no |
| Wishlist | Open | no |
| Courier and tracking number | Open | no |

## G. Platform

| Facility | Status | Where |
| --- | --- | --- |
| Many businesses on one install | Done | `businessId` on every table |
| Plans with limits checked on the server | Done | `/admin/plans` |
| Super Admin panel | Done | `/admin` |
| Docker self-host | Done | `Dockerfile`, `docker-compose.yml` |
| Daily backup and tested restore | Done (not run here) | `scripts/backup.sh` |
| Offline sale in the browser, sent later | Partly | IndexedDB queue in POS |
| Android or desktop till app | Open | no |
| Thermal 58 mm and 80 mm print | Done | print page |
| A4 and A5 print | Done | print page |
| Multi-shop switch for one owner | Open | one business per login today |
| API for other software | Open | server actions only |
| Excel import of items and customers | Open | no |
| Nepali and English switch | Open | no |

## The short list to make this sellable

1. CBMS connection with a queue and a sync screen.
2. Corrected reports.
4. Annex 6 formats, sales book, PDF export and a backup button.
5. Nepali labels.
6. Batch and expiry.
7. Android offline till.
8. Multi-shop switch and stock transfer.
