# digitalbillingsystemweb

Reactify Billing System — a multi-tenant billing, POS and online store app for Nepal.

The app code is in [`reactify-billing/`](reactify-billing/). Read
[`reactify-billing/README.md`](reactify-billing/README.md) to set it up.

## What it does

- Billing and POS with PAN, 13% VAT when registered, Bikram Sambat dates and
  fiscal-year invoice numbers.
- Thermal (58 mm and 80 mm), A4 and A5 printing, plus Code 128 barcodes.
- Udharo ledger, suppliers, purchases, expenses, credit notes and VAT export.
- Online store with categories, coupons, reviews, delivery zones and returns.
- Roles for Super Admin, Owner, Staff and Customer.
- Free, Pro and Business plans with limits checked on the server.

## Quick start

```bash
cd reactify-billing
npm install
# make a .env file with DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL
npx tsx scripts/pg.ts        # local PostgreSQL on port 54329
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
npm run dev
```

## Docs

- [Requirements and status](docs/01-requirements.md)
- [Database schema](docs/02-schema.md)
- [Audit report](docs/03-audit.md)
- [Nepal market research](docs/04-nepal-market.md)
- [All facilities of a billing system](docs/05-facilities.md)
