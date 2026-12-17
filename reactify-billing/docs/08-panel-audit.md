# User Panel and Admin Panel audit, gap analysis and roadmap

Date: 17 December 2026.
Product: Reactify Billing System (`digitalbillingsystemweb`), a multi-business
billing, POS and online-store SaaS for Nepal.

This report is based on reading the code in `app/`, `actions/`, `components/`,
`lib/` and `prisma/schema.prisma`, plus the earlier code audit
(`docs/07-code-audit.md`). No code was changed for this report.

---

## 0. What the two panels are

The word "User Panel" can mean two things in this product. The code has three
faces:

1. **Public site and online store** (`app/(public)`, `app/store/[slug]`):
   marketing pages, a shop per business, checkout and an order page. Store
   buyers have **no login** today.
2. **Business dashboard** (`/dashboard`): the **User Panel**. Used by the
   business owner and staff. Each business is a Better Auth organization and
   sees only its own data.
3. **Super Admin panel** (`/admin`): used by the SaaS operator. It manages
   businesses, plans, the public website and the audit log.

The brief lists many customer-portal features (documents, support tickets,
payment submission, AI assistant). For this business model they map to:

- **Business owner / staff** = the User Panel (dashboard).
- **Online store buyer** = a lighter customer area (order link, returns).
- **SaaS operator** = the Admin Panel.

The gap analysis below says which brief items apply, which do not, and which
are missing.

---

## 1. User Panel audit (business dashboard)

### 1.1 What exists today

| Area | What is built | Files |
| --- | --- | --- |
| Overview | This month sales, total to collect, product count with low-stock count, order/invoice count, last 5 invoices, link to new invoice | `app/dashboard/page.tsx` |
| Sidebar | 20 links, filtered by plan (billing / ecommerce) and mode | `components/layout/app-sidebar.tsx` |
| Top bar | Business name, plan, role, user avatar menu with log out | `components/layout/topbar.tsx` |
| POS | Barcode/search, per-line VAT, split payment, digital VAT discount, offline queue | `app/dashboard/pos`, `actions/pos.ts`, `lib/offline/pos-db.ts` |
| Invoices | List with status filters (incl. cancelled), create, draft edit, issue, cancel with reason, copy label, print count, print (58/80 mm, A5), credit notes | `app/dashboard/invoices`, `actions/invoice.ts`, `actions/credit-note.ts` |
| Payments | List of payments (last 200) and record payment on an invoice | `app/dashboard/payments`, `actions/payment.ts` |
| Products and stock | Add/edit/hide products, categories, stock adjust, low-stock badge, label sheet, opening stock, purchase entry and supplier auto-create, expenses | `app/dashboard/products`, `categories`, `stock`, `labels`, `purchases`, `expenses` |
| Customers | Customer list and edit, ledger statement page | `app/dashboard/customers` |
| Online store tools | Orders list/detail with status and COD paid, returns with restock, coupons, reviews approval, storefront settings (text, delivery charge, payment toggles, publish), theme/hero settings, legal info, custom domain field | `app/dashboard/orders`, `returns`, `coupons`, `reviews`, `settings/storefront`, `actions/business.ts`, `actions/store-config.ts` |
| Reports | Monthly sales summary, payments by method, top items, profit report with date range, VAT register Excel export | `app/dashboard/reports` |
| Team | Members list, invite by email (staff or customer), pending invites shown as `/invite/{id}`, remove member | `app/dashboard/settings/team`, `actions/team.ts` |
| Plan | Current plan usage bars, plan cards, move to free plan only | `app/dashboard/settings/plan`, `actions/plan.ts` |
| Business settings | Name, mode, PAN, phone, address, VAT toggle, store link text | `app/dashboard/settings/business`, `actions/business.ts` |

### 1.2 What is missing (User Panel)

| Brief area | Status | Detail |
| --- | --- | --- |
| Profile and account | **Missing** | No page to change own name, email or password. `actions/auth.ts` has register, login, logout only. No password reset. No email verification. |
| Session management | **Missing** | No list of active sessions or "log out other devices". |
| Notifications | **Missing** | No `Notification` table, no bell, no unread count, no announcements. The only feedback is `?error=` text and redirects. |
| Onboarding | **Missing** | New business lands on an empty dashboard. No setup checklist (add PAN/VAT, add products, invite staff, open store, print first bill). |
| Recent activity | **Partial** | Recent invoices only. No staff activity feed for the owner, no recent orders/returns/payments list on one screen. |
| Global search | **Missing** | No search across invoices, customers, products. |
| Mobile navigation | **Broken** | Sidebar is `hidden ... lg:flex` and there is no mobile menu. On a phone the user cannot move between dashboard pages except by URL or browser back. Same on `/admin`. |
| Store link | **Incomplete** | Shows `/store/{slug}` as text. It does not show the clickable public storefront URL on the configured root domain. |
| Support and contact | **Missing** | Public `/contact` page is static text and links. No ticket, no in-app message to the operator, no history. |
| Plan upgrade path | **Partial** | Owner can only move to a free plan. Paid plans say "send a request to Reactify". There is no request form inside the app, no status, no history. No SaaS invoice or receipt for the subscription. |
| Team | **Partial** | Invite links are relative paths and cannot be copied as a full URL, resent or cancelled. Adding an existing user skips consent. No per-screen permission. |
| Account security | **Missing** | No 2FA (table exists), no login history, no account delete/export. |
| Multi-shop switch | **Missing UI** | `switchBusiness` helper and `switchActiveBusiness` action exist, no button. |
| Notifications preferences | **Missing** | SMS helper exists (`lib/sms.ts`), no caller. |

### 1.3 What is incomplete or misleading (User Panel)

- Team page text says "Customers only see their own orders." There is no
  customer login, so this is not true today.
- Staff can do almost everything except owner-only settings: cancel invoices,
  change stock, edit products, delete expenses. There is no written permission
  matrix.
- The plan page counts the owner inside "Staff" usage; the team invite check
  counts only `role = staff`. Two different numbers for the same plan limit.
- `docs/03-audit.md` and parts of the team text are older than the code.
- The answers from the earlier audit still apply: month boundary and BS/AD
  dates use server time, not Kathmandu; return "restock" checkbox does nothing;
  POS first print is marked copy; print count rises on a cancelled print dialog.

### 1.4 What needs improvement (User Panel)

- Mobile navigation (drawer or bottom bar).
- Empty states and a first-run checklist on the overview.
- Consistent loading and error pages (`error.tsx`, `loading.tsx` absent).
- Money screens need confirmation dialogs (cancel invoice, delete expense,
  suspend) and success messages; today only error text is shown.
- Payments list and other lists have no search/filter/paging (fixed `take: 200`).
- Store customer pages: no search, no category browse, no order lookup by
  phone + order number; product page shows exact stock count.
- Dashboard overview loads all open invoices to sum the balance in JS. With
  many rows this should be an SQL aggregate.

---

## 2. Admin Panel audit (Super Admin)

### 2.1 What exists today

| Area | What is built | Files |
| --- | --- | --- |
| Access | Layout checks `session.user.role === "super_admin"`, redirects others to `/dashboard`. Every admin action calls `requireSuperAdmin()`. | `app/admin/layout.tsx`, `lib/tenant.ts` |
| Overview | Counts: businesses, users, active plans, total invoiced across tenants; list of 8 newest businesses | `app/admin/page.tsx` |
| Businesses | Table of all businesses with plan, mode, VAT, member/product/invoice counts, joined date; set plan from a drop-down; suspend/restore | `app/admin/businesses/page.tsx`, `actions/plan.ts`, `actions/cms.ts` |
| Plans | List, create, edit plans; limits and feature flags | `app/admin/plans`, `actions/plan.ts` |
| Website CMS | Site settings JSON / hero, banners, menus/menu items, pages with publish flag, public `/pages/[slug]` | `app/admin/website/*`, `actions/cms.ts`, `app/(public)/pages/[slug]` |
| Audit log | Last 200 audit rows with time, business, actor, action, entity | `app/admin/audit/page.tsx` |

### 2.2 What is missing (Admin Panel)

| Brief area | Status | Detail |
| --- | --- | --- |
| Business analytics | **Partial** | Only 4 counts. No new registrations today/week, active vs suspended, total orders, pending payments, revenue from plans, recent activity, alerts. "Invoiced" is tenants' sales (GMV), not platform income. |
| Users | **Missing page** | Users are only counted. No user list, search, profile, ban/unban, reset help, or view of a user's businesses. |
| Tenant detail | **Missing** | No page for one business: owner and members, plan history, usage vs limits, store status, recent orders/invoices, suspend reason. |
| Search and filter | **Missing** | Businesses and plans pages have no search, filter, sort or paging. |
| Subscriptions and revenue | **Partial data, no UI** | `Subscription` rows are written on plan change but never read by any page. No SaaS invoice, payment record or renewal list. |
| Support tickets | **Missing** | No way for a tenant to ask for help and for an admin to answer. Plan change requests and bugs go by email or chat outside the app. |
| Announcements and notifications | **Missing** | No in-app banner or message to all businesses or one business. No notification table. |
| Payments review | **Missing** | For the SaaS itself there are no submitted payments to verify. Tenant invoices/payments are not visible to the admin at all (correct for privacy unless support needs a scoped view). |
| Staff roles | **Missing** | Only one admin level (`super_admin`). No support or billing staff role, no restricted actions. |
| Staff activity | **Partial** | Audit log shows last 200 rows, no filters, no export, no search by actor/business/action. |
| CMS safety | **Partial** | Delete actions for banner/page throw raw errors on missing id; site settings "other key" accepts raw JSON with no schema; menus have no reorder UI. |
| Reports and exports | **Missing** | No CSV/Excel export of businesses, plans, audit log or revenue. |
| System health | **Partial** | `/api/health` returns `{ ok, database }`. Not shown in the admin. No backup, queue or integration status. |
| Mobile navigation | **Broken** | Admin sidebar is hidden below `lg` and there is no menu button. |
| Suspension UX | **Partial** | Suspending a business makes its users land on `/register` with no message; admin does not record a reason. |
| Plan limits accuracy | **Incomplete** | Plan form edits `maxBranches`, `allowCustomDomain`, `allowSms`? (schema has them; check form fields) but the app enforces only some limits. SMS and branches are not built. |

### 2.3 What needs improvement (Admin Panel)

- Sidebar links to one long page list; needs grouping (Operations, Accounts,
  Content, System) and a mobile drawer.
- Tables need search, filters, sorting and paging before tenant count grows.
- Sensitive actions (suspend, plan change, delete page) need confirmation and a
  reason field.
- Audit log must record every admin action (it does not record banner/menu/page
  edits, suspension reasons or admin logins today).
- Admin page queries load full tables in memory; move to aggregates.

---

## 3. User-to-Admin workflow check

| Customer / user action | Appears in business dashboard | Appears in Admin Panel | Notification | Verdict |
| --- | --- | --- | --- | --- |
| Store order placed | `/dashboard/orders` (dynamic, fresh on load) | No | None | Partial: no alert to owner, no admin view |
| eSewa / Khalti payment | Order payment row updates via callback | No | None | Partial |
| COD marked paid | Order detail, staff action | No | None | OK for shop |
| Return request from order page | `/dashboard/returns` as `REQUESTED` | No | None | Partial: no alert, no reply thread |
| Product review | `/dashboard/reviews` pending | No | None | Partial |
| POS sale / invoice / payment | Dashboard and lists | Audit log only | None | OK |
| Sign-up / new business | n/a | `/admin/businesses` row | None | Partial: no alert to operator |
| Plan change request | No form | No | None | Missing |
| Support question | Public contact page only (static) | No | None | Missing |
| Report a problem | No | No | None | Missing |
| Staff invite accepted | Team list updates | No | None | OK |

There is **no notification system at all** (no table, no UI, no polling, no
email/SMS sender connected). Every new customer action is visible only when
someone opens the right page. The brief's key workflow (action → admin alert →
admin responds → customer sees update) is therefore mostly **not built**. This
is the largest product gap after the security issues in `07-code-audit.md`.

---

## 4. Gap analysis

Priority words: **P0** = must fix before showing or selling; **P1** = needed for
a professional panel; **P2** = valuable later; **No** = does not fit this
product now.

| # | Gap | Area | Priority | Fits product? |
| --- | --- | --- | --- | --- |
| 1 | Tenant isolation holes (customer/product id, Khalti order lookup) | Security | P0 | Yes (from `07-code-audit.md`) |
| 2 | No mobile navigation in dashboard and admin | UX | P0 | Yes |
| 3 | No profile / password / session page | Account | P0 | Yes |
| 4 | No notification center (business and admin) | Workflow | P0 | Yes |
| 5 | No support / help requests between business and operator | Workflow | P1 | Yes |
| 6 | No onboarding checklist and useful admin overview metrics | Onboarding / analytics | P1 | Yes |
| 7 | Admin cannot see one business in detail or search tenants | Admin | P1 | Yes |
| 8 | No user management in admin (list, suspend, help) | Admin | P1 | Yes |
| 9 | No plan request / SaaS invoice flow | Billing of SaaS | P1 | Yes |
| 10 | Staff permission matrix and owner-visible activity | Roles | P1 | Yes |
| 11 | Team invite UX (full link, resend, cancel, consent) | Team | P1 | Yes |
| 12 | Lists lack search, filter and paging | UX | P1 | Yes |
| 13 | No announcements (maintenance, new feature) | Notifications | P2 | Yes |
| 14 | No CSV/Excel exports for admin reporting | Reports | P2 | Yes |
| 15 | No store customer login / order history | Customer portal | P2 | Yes, later |
| 16 | No online payment for the SaaS plan | Billing | P2 | Yes, later |
| 17 | Document upload / verification | Documents | No | Not a document business |
| 18 | AI assistant | Support | No | Not now |
| 19 | Full helpdesk (SLA, routing, chat) | Support | No | Overkill now |
| 20 | Admin impersonation of a business | Support | No (P2 with audit and reason if ever) | Risky |
| 21 | Multi-branch, POS register close, day book | Billing features | P2 | Yes (already in roadmap) |
| 22 | CBMS integration | Compliance | P2 (separate track) | Yes, big effort |

---

## 5. Security and permission review (summary)

- Server-side checks exist on every action (`requireBusiness`,
  `requireOwner`, `requireSuperAdmin`). Pages filter by `businessId`.
- Open issues from `07-code-audit.md` still apply: cross-tenant customer link
  in `updateDraftInvoice`; product ids accepted without ownership check in
  invoice and POS; Khalti callback looks up order by per-business number;
  callbacks can revive cancelled orders; staff can perform sensitive actions
  (cancel, stock, delete) with no separate permission; login rate limit by
  email can lock a user out; no `error.tsx`.
- The invite flow adds an existing account to a business without the person's
  consent, and invite links show only a relative path.
- Customer role in the member table has no screens; the team page text
  overstates it.
- Admin actions are audited only for plan changes. CMS edits, suspension and
  staff changes are not fully logged.
- Secrets stay server-side; `.env*` is ignored; `.env.production.example` is
  the only tracked env file.
- No automated security or regression tests exist.

---

## 6. Prioritized roadmap

The order below follows the audit → fix → build order. Each item is done alone,
checked, and reported before the next one starts.

### Phase 1: Make the base safe (P0)

1. **Close tenant isolation holes** (customer/product ownership in invoice
   create/update and POS; Khalti callback by order id). Files:
   `actions/invoice.ts`, `actions/pos.ts`, `app/api/payments/khalti/callback/route.ts`,
   a new `lib/tenant-records.ts`.
2. **Mobile navigation for Dashboard and Admin** (drawer sidebar, menu button
   in top bar, grouped admin links). Files: `app/dashboard/layout.tsx`,
   `app/admin/layout.tsx`, `components/layout/*`.
3. **Account page: profile, change password, sessions** using Better Auth
   server APIs. Files: new `app/dashboard/settings/account/page.tsx`,
   `actions/account.ts`, topbar link.
4. **Error and loading states** plus a clear "business suspended" page.
   Files: `app/error.tsx`, `app/dashboard/error.tsx`, `app/(auth)/...`,
   `app/(public)/error.tsx`.

### Phase 2: Connect users to admins (P1)

5. **Notification core.** New `Notification` table (userId, businessId?, type,
   title, body, link, readAt). Bell in top bar with unread count, list page,
   mark as read. Server helper `notify()` called inside existing transactions.
   Start with: new order (owner), new return request, new review, new
   business sign-up (super admin), plan request reply.
6. **Support tickets.** `SupportTicket` + `SupportMessage` tables. Business
   creates a request with subject, category, message; admin sees a queue with
   status, priority, assignee; both sides reply in a thread; status changes
   notify the other side. Pages under `/dashboard/support` and `/admin/support`.
7. **Onboarding and honest overview.** First-run checklist on `/dashboard`
   stored from real data (PAN/VAT, first product, first invoice, staff, store);
   admin overview with real KPIs: new businesses this week, active/suspended,
   total orders, pending payments, plan request queue, recent sign-ups, recent
   audit events.
8. **Admin tenant detail and search.** `/admin/businesses/[id]` with profile,
   members, plan history, usage, store status, suspend with reason, recent
   audit. Search/filter/paging on the businesses list.
9. **Plan requests and SaaS invoices.** Owner submits "upgrade to Pro" from
   Plan page; admin approves from a queue (sets plan, logs it); both sides see
   history. Later: generate a simple SaaS receipt record.

### Phase 3: Operator tools and polish (P1/P2)

10. **Admin users page** (list, search, view businesses of a user, ban/unban
    with reason and audit).
11. **Permission matrix and owner activity.** Write down what staff can do;
    enforce in one place; add an owner page showing recent staff actions
    (from `AuditLog`).
12. **Team invite upgrades:** full URL, resend/cancel, expiry feedback,
    acceptance notice.
13. **Announcements:** admin creates a banner/message for all users or one
    business; shown in dashboard with dismiss; stored in `Notification`.
14. **Lists and reports:** shared search/filter/paging pattern for invoices,
    payments, products, customers, admin businesses and audit; CSV export for
    admin lists.
15. **Keep the existing security/correctness fixes from `07-code-audit.md`**
    in between: atomic stock helper, payment lock, Kathmandu date helper, order
    payment rules, marketing text, `xlsx` check.
16. **Tests:** unit tests for VAT/numbers/dates and end-to-end flows for
    sign-up → first invoice → order → notification → support reply → plan change.

### Later / not now

Store customer login and order history, delivery zones, store search and
categories, customer-facing document area (not applicable), AI assistant (not
applicable), full helpdesk, online SaaS payment, multi-branch, CBMS.

---

## 7. Testing and verification status

- No automated tests exist in the project.
- Last known checks (17 December 2026, after the print change):
  `npx tsc --noEmit`, `npx eslint .` and `npm run build` all exit 0.
- Panel flows were checked in the browser preview earlier: login, dashboard,
  labels, statement, profit report, invoice print A5 and 80 mm fallback.
- The workflows in brief section 11 (registration, order → admin receipt,
  assignment, notifications, payment approval) are **not testable today**
  because notifications, support, assignment and admin payment review do not
  exist. They will be tested as each item above is built.
- Security tests done earlier (rate limit, eSewa signature, owner/admin role
  gate, tenant 404, invoice lock) are recorded in `docs/03-audit.md`.

## 8. Deployment readiness

- Code: builds and type-checks. No open database migration needed for this
  report.
- GitHub push: blocked. Local `main` has commits not pushed because no
  `GITHUB_TOKEN` secret exists and the connected GitHub account cannot access
  `reactifysofttech/digitalbillingsystemweb`.
- Production host: earlier checks showed `www.digitalbillingsystem.reactifysofttech.com.np`
  returning Coolify 503; no Coolify token or SSH in the workspace. Production
  deploy is blocked until access is provided.
- Before production: close P0 items, set production env (`DATABASE_URL`,
  `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`,
  `NEXT_PUBLIC_ROOT_DOMAIN`, admin login), run migrations, test restore from
  backup.

## 9. Next improvement (proposed, item 1)

**Title:** Close tenant isolation holes in invoice, POS and Khalti payment.

**Why:** Two High risks from the code audit let a crafted request link another
business's customer or product, and the Khalti callback finds an order by a
number that repeats in every business. Fixing this first protects every tenant
before any new panel feature is added.

**Files:** `actions/invoice.ts`, `actions/pos.ts`,
`app/api/payments/khalti/initiate/route.ts`,
`app/api/payments/khalti/callback/route.ts`, lib payment types, and one new
helper module `lib/tenant-records.ts`.

**Approach:** add `customerFor(formData, businessId)` and
`ownedProductIds(lines, businessId)` helpers. Use them in `createInvoice`,
`updateDraftInvoice` and `savePosSale`. Reject or null a foreign id. For
Khalti, send `order.id` as `purchase_order_id` (or store it in the payment
reference) and look the order up by id and business. No schema migration is
needed.

**Expected outcome:** a form that sends another shop's customer id is refused;
invoice lines can only point at the shop's own products; Khalti payment
callbacks resolve the exact order. Covered by a small script test and by
`tsc`, `eslint` and `build`.
