# Reactify Billing System

Multi-tenant billing and e-commerce for Nepali businesses. Next.js App Router, TypeScript,
Tailwind, shadcn/ui, PostgreSQL, Prisma 7 and Better Auth.

## Run it

```bash
npm install

# 1. Start the local PostgreSQL server (no root needed)
npx tsx scripts/pg.ts        # port 54329, data in .pgdata

# 2. Apply the database schema
npx prisma migrate deploy
npx prisma generate

# 3. Seed plans, users and demo data
npx prisma db seed

# 4. Start the app
npm run dev
```

Open http://localhost:3000.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | admin@reactify.np | Admin@12345 |
| Owner (Sunrise Traders) | owner@demo.np | Owner@12345 |

The demo store is at `/store/sunrise-traders`.

## What is included

- **Tenants** — Better Auth `organization` is the business. Every business table carries
  `businessId`, and every query resolves it from the signed-in member. Roles: Super Admin,
  Owner, Staff, Customer.
- **Billing** — products, stock, customers, invoices with PAN, VAT at 13%, 5% or 0% per line
  only when the business is VAT registered, line and invoice discounts, payments, credit notes,
  print count (the first print is the original, later prints say "Copy of Original") and reports.
  Money is integer paisa; NPR 1 = 100 paisa.
- **Invoice lock** — issued invoices cannot be edited or deleted in the app (`actions/invoice.ts`)
  and in the database (`invoice_lock` trigger). Credit notes are the only correction.
- **Plans** — Free, Pro and Business rows in the `plan` table, editable in `/admin/plans`.
  Limits on staff, products, customers and invoices per month are enforced in server actions.
- **Storefront** — `/store/[slug]`, cart in the browser, checkout, orders and stock updates.
  Cash on delivery works without keys. eSewa and Khalti need keys (below).
- **Dynamic website** — landing hero, features, banners, menus and pages come from the database
  and are editable in `/admin/website`.
- **Time and money** — timestamps are stored in UTC and shown in Asia/Kathmandu. Nepali fiscal
  year numbers (2082, 2083) are used for document numbers.

## Counter billing, print and export

- **POS** — `/dashboard/pos`: search or scan a barcode, quantity, split cash and digital
  payment, then print. Stock goes down in the same database transaction as the invoice.
  If the browser is offline the sale is kept in IndexedDB and sent when the connection returns.
- **Print** — `/dashboard/invoices/[id]/print?format=58mm|80mm|a5`. A5 works with any
  printer through the browser print dialog. The 58/80 mm views suit
  thermal printers. Reprints show "Copy of Original". Each invoice carries a Code 128 barcode of
  its number, the BS and AD dates, and the total in words.
- **VAT register** — the button on `/dashboard/reports` downloads an `.xlsx` file with a summary,
  the sales register and the purchase register.
- **Nepal helpers** — `lib/nepal/vat.ts` (13% VAT), `lib/nepal/bs-date.ts` (Bikram Sambat),
  `lib/nepal/currency.ts` (NPR and amount in words), `lib/nepal/districts.ts` (77 districts).

## Plans

| Plan | Price | Invoices | Products | Staff | Own domain | SMS |
| --- | --- | --- | --- | --- | --- | --- |
| Free | NPR 0 | 100 / month | 50 | 1 | No | No |
| Pro | NPR 1,499 / month | Unlimited | Unlimited | 5 | Yes | No |
| Business | NPR 3,499 / month | Unlimited | Unlimited | Unlimited | Yes | Yes |

A limit of `-1` means unlimited. Super Admin edits the rows in `/admin/plans`.

## Production

Live at https://www.digitalbillingsystem.reactifysofttech.com.np/. Hosted with
Coolify and Docker. See `docs/06-deployment.md` for the required environment
variables, deploy steps, the health check (`/api/health`) and the production
seed rules (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

### Start on Windows

`npm start` runs `next start` and works in Windows Command Prompt and
PowerShell. It does not use shell variables. Build first, then start:

```bat
npm run build
npm start
```

To use another port in Command Prompt:

```bat
set PORT=3100 && npm start
```

To use another port in PowerShell:

```powershell
$env:PORT=3100; npm start
```

Linux and Docker still start the app with `next start`. On Linux or macOS,
use `PORT=3100 npm start` locally.

## Self-host with Docker

```
docker compose up -d --build
```

The app runs migrations at start. Put `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET` and the payment
keys in `.env`; do not commit them.

## Backup and restore

```
./scripts/backup.sh                          # daily dump to ./backups, keeps 14 days
./scripts/restore.sh backups/reactify-YYYYmmdd-HHMMSS.sql.gz
```

The restore script loads the file into `reactify_restore_test` first and prints the table count.
Drop that test database when the check passes. The `backup` service in `docker-compose.yml` runs
the backup once a day.

## Payment keys

Set these in `.env` for eSewa and Khalti. Without them the methods are hidden or reply
"not configured".

```
ESEWA_PRODUCT_CODE=EPAYTEST
ESEWA_SECRET_KEY=8gBm/:&EnhH.1/q
ESEWA_BASE_URL=https://rc-epay.esewa.com.np/api/epay/main/v2/form

KHALTI_SECRET_KEY=
KHALTI_BASE_URL=https://a.khalti.com/api/v2

FONEPAY_MERCHANT_CODE=
FONEPAY_SECRET_KEY=

SMS_PROVIDER=sparrow
SMS_API_TOKEN=
SMS_FROM_IDENTITY=Reactify

NEXT_PUBLIC_ROOT_DOMAIN=localhost:3000
```

`NEXT_PUBLIC_ROOT_DOMAIN` turns on store subdomains: `shop.localhost:3000` opens that shop's
store page. A custom domain from the dashboard also lands on the same store.

## Docs

- `docs/01-requirements.md` — every requirement with its status (Done, Partly, Open)
  and the page or file that holds it. Start here.
- `docs/02-schema.md` — database tables and the rules kept in the database.
- `docs/03-audit.md` — audit results, fixed defects and open risks.
- `docs/04-nepal-market.md` — Nepal market research: IRD rules, thresholds,
  fines, competitor prices and what to build next.
- `docs/05-facilities.md` — every facility of a billing system, with the status
  in this project.

## Rules

- Issued invoice edits and deletes raise a database error.
- The server re-checks plan limits and business ownership; hiding a button is not the gate.
- Cancelling an order puts stock back. COD orders become paid when staff press
  "Mark payment as received".
- `lib/generated/prisma` and `.pgdata` are local and not committed.
