# Code audit and improvement plan

Date: 17 December 2026.
Scope: the whole `reactify-billing` codebase (Next.js app, server actions,
lines, database schema, print pages, docs).
Method: read the source files, check the schema and migrations, check lint,
typecheck and build.

This report is for developers. It does not change behaviour. The only code
change made with this report is the removal of the A4 print option (see
section 5).

---

## 1. Codebase audit

### Size and shape

| Part | What is in it |
| --- | --- |
| `app/` | 76 files, about 8,750 lines. Pages and routes only. |
| `actions/` | 21 files, about 3,200 lines. Server actions (`"use server"`). |
| `components/` | 38 files, about 3,300 lines. UI, POS, store, billing, shadcn/ui. |
| `lib/` | 22 own modules (about 1,500 lines) plus the generated Prisma client. |
| `prisma/` | One schema (about 60 models) and 11 migrations. |
| `proxy.ts` | Next.js 16 proxy: subdomain rewrite, apex to www, cookie gate. |

The stack is current and the base is sound: Next.js 16 App Router, React 19,
Prisma 7 with PostgreSQL, Better Auth 1.7, Tailwind 4, Zod, strict TypeScript.

### What is good

- Clear folder split: routes in `app/`, mutations in `actions/`, helpers in
  `lib/`, UI in `components/`. A new developer finds things fast.
- Server Components fetch data directly with Prisma. No client-side data fetch
  code to maintain.
- Every server action starts with a tenant check (`requireBusiness`,
  `requireOwner`, `requireSuperAdmin`). Every query filters on `businessId`.
  I found no missing tenant filter in reads.
- Money is integer paisa everywhere. VAT math lives in one file (`lib/vat.ts`)
  and has clear comments.
- `lib/tenant.ts`, `lib/rbac.ts`, `lib/numbering.ts`, `lib/rate-limit.ts`,
  `lib/datetime.ts` are small, single-purpose and easy to read.
- Issued invoices are locked by a database trigger, not only app code.
- The comments explain the "why" in most places (for example the cancel and
  POS code).

### What is weak

- **No test suite at all.** No unit tests, no integration tests, no end-to-end
  tests. Every check so far was manual. Any refactor is risky.
- **No service layer.** Business rules live inside action functions. Pages
  re-calculate some of the same things again (totals in the form, invoice
  detail and print page; the month-start date in four places).
- **Very large page components.** `app/(public)/page.tsx` (566 lines),
  `components/pos/pos-terminal.tsx` (522), the invoice detail page (489),
  `components/billing/invoice-form.tsx` (418), the print page (351) mix data,
  layout and long inline lists. They work, but they are hard to read and to
  change.
- **Generated Prisma client inside `lib/generated/`** is normal for Prisma 7,
  but `find` and editor search hit 90,000 generated lines unless excluded.
- **Docs drift.** `docs/03-audit.md` still says "No product variants or
  category screens" and lists four print formats. `README.md` and the public
  pages repeat features that the 17 December review of `05-facilities.md` marked
  as missing (store search, category browse, delivery zones, SMS alerts).
- **No `error.tsx` or `loading.tsx`.** A thrown error such as `NO_BUSINESS`
  shows the default Next.js error page.

## 2. Human readability

### Duplicated code (real copy-paste, not shared helpers)

| What is copied | Where | Fix |
| --- | --- | --- |
| `function text(formData, key)` | 15 action files | One helper in `lib/form.ts` |
| `function go(path, error)` and `redirect(...?error=)` | 9 action files | One helper, one error convention |
| Payment method lists (`METHODS`, `methods`, `allowed`, handler checks) | `actions/pos.ts`, `payments.ts`, `expenses.ts`, `checkout.ts`, invoice page | One const in `lib/vat.ts` or a new `lib/payments.ts` |
| Month-start date + invoice count + plan limit check | `actions/invoice.ts`, `actions/pos.ts` | One `assertInvoiceLimit(organization)` |
| "Decrease stock and write `stock_movement`" loop | `actions/pos.ts`, `checkout.ts`, `order.ts` (cancel), `invoice.ts` (cancel), `credit-note.ts`, `return.ts`, `product.ts` (opening), `purchase.ts` | One `lib/stock.ts` with `moveStock(tx, ...)` |
| "Read last ledger balance, write entry" | `actions/pos.ts`, `invoice.ts` (cancel) | One `lib/ledger.ts` |
| Totals table in HTML (`Subtotal`, `Discount`, `Taxable`, `VAT rows`, `Total`, `Paid`, `Balance`) | invoice detail page, print page, invoice form, POS | One `components/billing/totals.tsx` |
| Document number by counting rows (`RTN-...`, `PUR-...`) | `actions/return.ts`, `actions/store-return.ts`, `actions/purchase.ts` | Use `nextDocNumber` (add enum values) |
| Dashboard and admin layouts (sidebar, header, main) | two files | Shared `AppShell` |
| Radix/base-ui select, table, form patterns | many pages | Acceptable; keep. |

### Naming that misleads

- `lib/rbac.ts` holds **plan limits**, not roles. Roles are in `lib/tenant.ts`.
  Rename to `lib/plan-limits.ts`.
- `actions/business.ts` also handles storefront settings and business
  switching. Move storefront save to `actions/store-config.ts`.
- `components/billing/invoice-form.tsx` is 418 lines and contains its own line
  editor and totals. Split into `invoice-line-table.tsx` and
  `invoice-totals.tsx`.
- `lib/utils.ts` only re-exports `cn` from a third-party package called `cn`.
  Keep, but note it.

### Misleading or wrong comments

- `actions/category.ts` says "Products keep their place. The category link is
  cleared first." It is not cleared first; the database `SetNull` relation
  clears it. The code is right, the comment is wrong.
- `lib/offline/pos-db.ts` comment lists `discount` but the payload uses
  `discountPaisa`.
- `components/billing/print-button.tsx` calls `markInvoicePrinted` before
  `window.print()`. If the user cancels the dialog, the count still rises.

### Over-complicated spots

- `actions/business.ts` `switchActiveBusiness` calls `requireBusiness()` three
  times in one function. One call is enough. No screen uses it yet.
- `lib/nepal/bs-date.ts` `fromAd` converts AD to BS and back. It is not used.
- `app/dashboard/settings/storefront/page.tsx` has 308 lines mixing three
  forms (storefront, legal info, domain, theme). Split into components.
- `proxy.ts` contains three jobs (redirect host, rewrite storefront, cookie
  gate). Fine for now, but keep it short and documented.

## 3. Architecture review

### Current architecture

- **Rendering:** Server Components per route; `export const dynamic =
  "force-dynamic"` on almost every page so data is always fresh and the build
  does not need a database.
- **Mutation:** Server Actions called from `<form action={...}>`. Errors are
  passed back in the URL (`?error=`). Success usually redirects.
- **Multi-tenancy:** Better Auth `organization` plugin = one business. Every
  business table has `businessId`. The active business is stored on the session
  (`activeOrganizationId`).
- **Auth:** cookie gate in `proxy.ts` (fast check only). Real checks in
  layouts and actions.
- **Storage:** PostgreSQL only. No file storage; images and receipts are URLs.
- **Money:** integer paisa and basis points. Good.
- **Dynamic storefront:** store settings, theme colours, hero text, footer and
  store CMS pages live in the database. The public site menu also comes from
  the database.
- **Printing:** server-rendered HTML with per-format CSS `@page` rules and the
  browser print dialog.
- **Offline POS:** IndexedDB queue (Dexie), flushed to a server action.

### Strengths

- The dynamic requirement is met: prices, products, storefront text, plans,
  CMS pages and menus are database-driven, not hard-coded.
- Tenant isolation is consistent in reads.
- Transactions cover the money paths (POS sale, order, credit note, cancel).
- Plan limits are checked on the server.
- The database trigger for invoice locks gives real protection.

### Weaknesses

- **Tenant isolation depends on every query remembering `businessId`.** One
  forgotten filter is a data leak between shops. It already happened once
  (`updateDraftInvoice` customer). A Prisma client extension with
  tenant-scoped helpers would make this automatic.
- **Schema gaps for production:**
  - Roles and status-like fields (`Member.role`, `Invitation.role`,
    `User.role`, `Organization.businessType`, `Expense.category`) are `String`,
    not enums.
  - Dead or half-used tables and fields: `DeliveryZone`, `ProductImage`,
    `ProductVariant`, `TwoFactor`, `Subscription` (written, never read for
    access), `Supplier.openingBalancePaisa`, `Customer.userId`,
    `Product.brand`-like fields are absent.
  - No soft delete. Deleting an expense, page or banner removes the row.
  - No idempotency key on offline POS sync or payment callbacks, so a repeated
    call can create a second record (POS) or is harmless (payments use
    `updateMany`).
- **Scalability of reports and lists:** reports, profit report, VAT export and
  the dashboard load full tables into memory and sum in JavaScript. Invoices
  list is capped at 200 rows with no paging. The store loads every active
  product. This is fine for a small shop and will hurt at tens of thousands of
  rows.
- **No background jobs or queue.** SMS, CBMS and email need one later.
- **Rate limits live in PostgreSQL.** Two to three queries per request; fine
  for now, but a shared store (Redis) is better when scaled.
- **Docs are hand-written and can drift** from code. Keep them short and link
  each claim to a file.

## 4. Technical issues found

Severity: **High** = data leak or wrong money; **Medium** = wrong result,
race or broken promise; **Low** = cleanup or polish.

### High

1. **Cross-tenant customer link in draft edit.**
   `actions/invoice.ts` `updateDraftInvoice` writes `customerId` from the form
   without checking it belongs to the business. `createInvoice` checks; update
   does not. A crafted form can attach another shop's customer to a draft.
   Fix: reuse a `customerFor(formData, businessId)` helper (same as
   `categoryFor` in `actions/product.ts`).
2. **Cross-tenant product link on invoice lines.**
   `createInvoice`, `updateDraftInvoice` and `actions/pos.ts` accept
   `productId` from JSON without checking it belongs to the business. Stock
   guard ignores a foreign product (so no stock change), but the invoice item
   still points at the other shop's product row.
   Fix: load valid product ids for the business once and set `productId: null`
   for unknown ones, and refuse a line whose product id is not owned.
3. **Khalti callback can pick the wrong shop's order.**
   `app/api/payments/khalti/callback/route.ts` looks up an order with
   `where: { number: purchaseOrderId }`. Order numbers are unique **per
   business**, not globally (`@@unique([businessId, number])`), so two shops
   both have `ORD-2083-0001`. The callback can mark the wrong shop's order
   paid. Fix: store the order id in the Khalti reference (or send `order.id` as
   `purchase_order_id` and look up by id). Also make order numbers unique per
   business only and never use them as a global lookup key.
4. **`xlsx` 0.18.5 is an old npm release with known security advisories**
   (prototype pollution and regular-expression denial of service). The export
   only writes trusted data today, so risk is low, but check for a maintained
   package (for example `exceljs`) before production.

### Medium

5. **Stock race on invoice issue.** `createInvoice`/`issueInvoice` read
   `stockQty`, add or subtract in JS, then write. POS and checkout use an
   atomic `updateMany ... stockQty >= qty` guard. Two invoice issues at the
   same time can oversell. Fix: use the same atomic guard in `stockForProducts`
   (or one shared `lib/stock.ts`).
6. **Cancel and credit-note double restock race.** Both read status / restock
   flag, then update and increment stock. Two clicks at once can restock twice.
   Fix: conditional `updateMany` on status and a `restocked: false` guard, or
   `SELECT ... FOR UPDATE` inside the transaction.
7. **Payment overpay race.** `recordPayment` reads `paidPaisa`, checks the
   balance, then adds. Two concurrent payments can pass the check. Fix: lock
   the invoice row (`FOR UPDATE`) or use an atomic conditional update. Also
   `recordPayment` writes no ledger row (documented gap).
8. **Month boundary uses server local time.** `monthStart.setHours(0,0,0,0)`
   in `actions/invoice.ts`, `actions/pos.ts`, dashboard and plan settings uses
   the server timezone (UTC in production), not `Asia/Kathmandu`. Invoices
   from 00:00 to 05:45 Nepal time on the 1st count in the wrong month. Fix:
   shared helper in `lib/datetime.ts` that builds month start in Kathmandu.
9. **BS/AD dates can be off by one day.** `lib/nepal/bs-date.ts` passes a JS
   `Date` to `nepali-date-converter`, which uses the server local time (UTC),
   and `formatBsAd` / the VAT export take the AD day with
   `toISOString().slice(0,10)` (UTC). An entry at 00:30 Nepal time shows the
   previous day. Fix: convert using the Kathmandu calendar date and use
   `toDateInput` for the AD side.
10. **Payment callbacks revive cancelled orders.**
    `esewa/callback` and `khalti/callback` set `status: "CONFIRMED"` without
    checking the current status. A cancelled order that was already restocked
    can become paid and confirmed without taking stock again. `markCodPaid`
    also completes a cancelled order. Fix: refuse payment on `CANCELLED`;
    decide one rule for late payment.
11. **Return form "restock" checkbox does nothing.**
    `actions/return.ts` `createReturn` reads `restock` and only writes it to the
    audit meta. Stock returns only when staff sets status `RECEIVED`. Either
    remove the checkbox at creation or apply it. (`app/dashboard/returns/page.tsx`
    line 140.)
12. **Count-based numbers for returns and purchases.**
    `RTN-<FY>-<count+1>` and `PUR-<FY>-<count+1>` count rows. Two concurrent
    saves can pick the same number and fail on the unique index. Fix: add
    `RETURN`, `PURCHASE` to `DocType` and use `nextDocNumber`.
13. **POS first print is marked "Copy of Original".**
    `actions/pos.ts` redirects to `.../print?copy=1`, and the print page treats
    `copy=1` as a copy. The counter print is a customer copy by design, but the
    screen says "The first print is the original." Decide one rule and write it
    down.
14. **Print count rises even when the dialog is cancelled.**
    `PrintButton` saves the count before `window.print()`. Move the count save
    after print (or to `afterprint`), or accept and document the behaviour.
15. **Login rate limit can lock out a victim.** Five wrong tries per email in
    10 minutes; anyone can do that to a known email. Also `clientIp()` trusts
    the first `X-Forwarded-For` value, which a direct client can fake if the
    proxy does not overwrite it. Fix: slow down by IP plus exponential backoff,
    cap email attempts higher, and trust only the proxy header set by Coolify.
16. **Errors in pages have no friendly screen.** No `app/error.tsx`; a missing
    business (`NO_BUSINESS`) or suspended business throws or redirects to
    `/register`, which confuses a logged-in user. Fix: `error.tsx` plus a
    "suspended" page.
17. **Marketing pages claim features that are not built.** Home says "Search,
    categories and product photos" and "Delivery zones"; pricing lists "SMS due
    and order alerts" and "Multi-branch stock sync". This is a truthfulness
    risk before a customer demo. Fix: align text with `docs/05-facilities.md`.

### Low

18. `createProduct` accepts negative opening stock. `adjustStock` read-modify-write
    is not atomic (lost update under two clicks).
19. `updateProduct` cannot change SKU, stock or track-stock; it silently ignores
    those form fields.
20. `lib/sms.ts` and `lib/payments/fonepay.ts` are unused. A store can pick
    Fonepay at checkout and is sent to the order page with a PENDING payment;
    there is no callback to mark it paid.
21. `POS` treats `COD` as a paid method (payment row `PAID`, bill `PAID`).
    Store COD creates a `PENDING` payment. Pick one rule.
22. `markInvoicePrinted(id)` trusts the id argument; fine, it checks the
    business. But the action has no rate limit and could be spammed.
23. `deleteBanner`, `deletePage` throw a raw error if the row is gone.
24. `Expense.method` type cast in `actions/expense.ts` lists `"COD"` in the
    type but not in the allowed list. Works, only typing noise.
25. `formatBsAd` AD part, VAT export AD date, and `monthKey` in reports use
    different date libraries/approach. Centralize.
26. `rateLimit` uses read then write in separate queries (not atomic); a small
    burst can slip through. Low risk on one server.
27. Docs: `docs/03-audit.md` is a dated record and still lists A4 as an old
    print format. It is stale for other reasons too; keep it as history.

## 5. Printing system

### How it works today

- Invoice print: `/dashboard/invoices/[id]/print?format=58mm|80mm|a5`
  (A4 option removed in this change). One file owns the paper table
  (`PAPERS`), the `@page` rule, the receipt HTML and the barcode size. Default
  is 80 mm. `copy=0|1` controls the "Copy of Original" label; the default is a
  copy when an issued invoice has been printed before.
- Labels: `/dashboard/products/labels?qty=1|2|3|6` draws a 2/3 column grid of
  labels with Code 128 barcodes of the SKU.
- Statement: `/dashboard/customers/[id]/statement` prints the ledger table.
- Print button: shared client component; calls `markInvoicePrinted` for issued
  invoices, then `window.print()`.

### Change made now

- Removed the **A4** paper option from the invoice print page and from the
  invoice detail buttons. A5 and the 58/80 mm rolls stay.
- Removed hard-coded `@page { size: A4 }` from the statement and label pages.
  They now use the printer's selected paper with a fixed margin, so the app no
  longer depends on A4. The label grid keeps its 2/3 columns and fits A5 or
  Letter too.
- Updated the on-page hints, the public home/features pages and the docs that
  advertised A4 printing.

### Printing recommendations

- Move the `@page` CSS into one shared `lib/print.ts` (margin, font, page size
  per format) so invoice, labels and statement do not repeat `<style>` blocks.
- Split the 351-line invoice print page into `components/billing/invoice-sheet.tsx`
  (markup) and the page (data + paper picker). Same for labels.
- Save the print count only after the print dialog closes (use `afterprint`),
  and write down whether a POS first print is an original or a customer copy.
- Add a print CSS test (at least a build check that every format URL returns
  200 and contains its own `@page` rule). No automated test exists today.

## 6. Improvement plan, one by one

Ordered by risk and value. Do them one at a time, run lint, typecheck and build
after each, and add one small check per change.

### P0: safety and correctness (do first)

1. **Tenant-safe helpers for untrusted ids** (`customerFor`, `productsFor`)
   and use them in invoice create/update and POS. Closes High #1 and #2.
2. **Khalti callback lookup by order id** (and any other global lookup by
   per-business number). Closes High #3.
3. **Shared `lib/stock.ts`** with atomic guarded stock changes plus movement
   rows; use it in invoice issue, POS, checkout, cancel, credit note, order
   cancel, returns, purchase and adjustment. Closes #5, #6, #18.
4. **Lock invoice payment row / conditional update** in `recordPayment`. Closes #7.
5. **One Kathmandu date helper** for month start, BS conversion and AD day.
   Closes #8, #9.
6. **Order payment rules:** block payment on cancelled orders; one rule for
   POS COD; remove or wire the return "restock" checkbox; decide POS copy rule.
   Closes #10, #11, #13, #21.
7. **Align public marketing text** with `docs/05-facilities.md`. Closes #17.
8. **Error boundary and loading states** (`app/error.tsx`, suspended page).
   Closes #16.

### P1: maintainability (small, frequent, safe)

9. **Shared form helpers** (`lib/form.ts`: `text`, `numberField`, `go`) and one
   error-redirect convention; remove 15 copies.
10. **Rename `lib/rbac.ts` to `lib/plan-limits.ts`** and move storefront writes
    out of `actions/business.ts`.
11. **One `assertInvoiceLimit`** used by invoice create, POS and any future
    invoice writer.
12. **Shared totals table component** for invoice detail, print page, form and
    POS.
13. **Use `nextDocNumber`** for returns and purchases (add enum values + one
    migration).
14. **Split large files:** print sheet, invoice form lines, storefront
    settings, public home sections.
15. **Remove dead code and schema:** unused helpers, unused fields/tables, or
    mark them clearly as planned; fix wrong comments.
16. **Update `README.md` and `docs/03-audit.md`** so they match 17 December.

### P2: growth and production readiness

17. **Add tests:** start with unit tests for `lib/vat.ts`, `lib/numbering.ts`,
    `lib/datetime.ts` and `lib/nepal/bs-date.ts` (no database needed), then one
    end-to-end flow for POS sale, invoice issue, payment and cancel.
18. **Paginate and filter lists** (invoices, products, customers, orders) and
    push report sums into SQL aggregates.
19. **Typed schema cleanup:** enums for roles and types; validate JSON columns
    with Zod (store theme/sections, settings).
20. **Order numbers scoped per business** and never used as global keys;
    consider a short random suffix for customer-facing order links.
21. **Replace or verify `xlsx`**, add dependency review in CI.
22. **Idempotency keys** for offline POS sync so a repeat flush cannot make two
    bills.
23. **Rate limits:** trust only the proxy IP header; consider a shared store.
24. **Then** continue the functional gaps from `docs/05-facilities.md`
    (CBMS, store search/categories, delivery zones, customer login, reports).

Keep the stack and structure as they are. Most of the work is moving repeated
logic into small `lib/` modules and tightening a few transactions. That gives
the biggest gain in readability, safety and maintainability without
re-architecting the app.
