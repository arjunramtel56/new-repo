# Requirements and status

Last updated: 13 December 2026.

This page is the single list of what the system must do. Each line shows the
status and where to find it. Status words: **Done**, **Partly**, **Open**.

See also `docs/04-nepal-market.md` for the IRD rules and competitor prices, and
`docs/05-facilities.md` for the full facility list with its status.

## Stack and shape

| Requirement | Status | Where |
| --- | --- | --- |
| Next.js App Router, TypeScript, Tailwind, shadcn/ui | Done | `app/`, `components/ui/` |
| PostgreSQL with Prisma 7 | Done | `prisma/schema.prisma` |
| Better Auth for login and business membership | Done | `lib/auth.ts`, `actions/auth.ts` |
| Zod checks on server actions | Done | `actions/*` |
| Roles: Super Admin, Owner, Staff, Customer | Done | `lib/tenant.ts`, `lib/rbac.ts` |
| Every business query filtered by `businessId` | Done | all `actions/*`, pages |
| Multi-tenant host routing (`shop.example.com` → `/store/shop`) | Done | `proxy.ts` |

## Billing

| Requirement | Status | Where |
| --- | --- | --- |
| PAN on the bill, 13% VAT only when VAT registered | Done | `lib/nepal/vat.ts`, invoice pages |
| Bikram Sambat and AD dates | Done | `lib/nepal/bs-date.ts` |
| Fiscal-year document numbers | Done | `lib/numbering.ts`, `document_counter` |
| Issued invoice cannot be edited or deleted | Done | app guard plus `invoice_lock` trigger |
| Credit notes for corrections | Partly | Amount, reason and full restock work; a part note still lists the full invoice lines |
| Print on A4 and A5 paper with any printer | Done | `/dashboard/invoices/[id]/print?format=a4` or `a5` |
| Print on 58 mm and 80 mm till roll | Done | same page, `format=58mm` or `80mm` |
| "Copy of Original" on reprint | Done | print page, `copy` switch |
| Code 128 barcode of the invoice number | Done | `components/billing/barcode.tsx` |
| Udharo ledger per customer | Done | `customer_ledger_entry`; print at `/dashboard/customers/[id]/statement` |
| Suppliers, purchases and expenses | Done | `/dashboard/purchases`, `/dashboard/expenses` |
| VAT register export to Excel | Done | `/dashboard/reports/vat` |
| Profit report with cost, expenses and margin | Done | `/dashboard/reports/profit` |
| Barcode labels to print on A4 | Done | `/dashboard/products/labels` |
| PDF export | Open | Excel only today |

## Online store

| Requirement | Status | Where |
| --- | --- | --- |
| Categories, photos, search | Partly | `/dashboard/categories` makes and edits categories; the product form sets a category, image, warranty and return policy; store pages show them. No variant screens |
| Delivery charge and free-delivery limit | Done | store settings, `actions/checkout.ts`, cart and order pages |
| Coupons | Done | `/dashboard/coupons` to make codes; the cart takes a code and the order applies it |
| Reviews | Done | `/dashboard/reviews` with approve and hide |
| Returns and refunds | Done | `/dashboard/returns`; receive puts stock back with a ledger row |
| Customer asks for a return from the order page | Done | `actions/store-return.ts`, `/store/[slug]/order/[id]` |
| Warranty and return policy on the product page | Done | `/store/[slug]/product/[id]`, product form |
| eSewa, Khalti, Fonepay, cash on delivery | Partly | Code is ready; live calls need merchant keys |
| Counter sales and online orders share stock and invoices | Done | `actions/pos.ts`, `actions/checkout.ts` |

## Plans and admin

| Requirement | Status | Where |
| --- | --- | --- |
| Free, Pro and Business plans with prices and limits in the database | Done | `prisma/seed.ts`, `/admin/plans` |
| Limits enforced on the server | Done | Staff seats count staff only; invite accept checks the plan |
| Custom domain on paid plans | Done | `actions/store-config.ts` |
| Website text, menus, banners and pages editable by Super Admin | Done | `/admin/website` |

## Safety and rules

| Requirement | Status | Where |
| --- | --- | --- |
| 2FA for Owner and Super Admin | Open | `two_factor` table only |
| Rate limiting on login, sign-up and store orders | Done | `lib/rate-limit.ts`, `rate_limit` table |
| Security headers in production | Done | `next.config.ts` |
| Payment callbacks checked by signature | Done | `lib/payments/esewa.ts`, callback route |
| Paid plan cannot be self-assigned | Done | `actions/plan.ts`, `/admin/businesses` |
| Audit log | Done | `audit_log`, `/admin/audit` |
| Secrets only in `.env` | Done | `README.md` key list |
| Nepali and English switch | Open | All screens are in English |
| Store legal fields shown (PAN, address, contact) | Done | store footer, business settings |
| Docker self-host in Nepal | Done (not run here) | `Dockerfile`, `docker-compose.yml` |
| Daily backup with a tested restore | Done (not run here) | `scripts/backup.sh`, `scripts/restore.sh` |

## Pages

| Page | Path |
| --- | --- |
| Landing | `/` |
| Features | `/features` |
| Pricing and plan compare | `/pricing` |
| About | `/about` |
| Contact | `/contact` |
| Terms of service | `/terms` |
| Privacy policy | `/privacy` |
| CMS pages | `/pages/[slug]` |
| Log in | `/login` |
| Sign up | `/register` |
| Staff invite | `/invite/[id]` |
| Dashboard | `/dashboard` and 18 sub-pages |
| Admin | `/admin` and 10 sub-pages |
| Storefront | `/store/[slug]` |
| Invoice print | `/dashboard/invoices/[id]/print?format=58mm|80mm|a5|a4` |
| 404 | any unknown path |
