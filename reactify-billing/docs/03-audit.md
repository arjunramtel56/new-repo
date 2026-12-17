# Audit of the whole site

Date: 13 December 2026. Scope: public site, dashboard, storefront, admin panel,
server actions, database rules. Method: code read, lint, typecheck, build, HTTP
checks with real sessions, and a live order with a coupon code.

## Review of 13 December 2026

### Checks

| Check | Result |
| --- | --- |
| `npx eslint .` | Pass, no errors and no warnings |
| `npx tsc --noEmit` | Pass |
| `npm run build` | Pass, all routes built |
| 8 public pages, 404 page | 200, unknown path 404 |
| 32 dashboard pages with an owner session | All 200 |
| 12 admin pages with a Super Admin session | All 200 |
| Store home, cart, product, order pages | All 200 |
| Invoice detail, edit guard, 3 print formats | 200, issued invoice edit is a redirect, each paper has its own `@page` size |
| Order with coupon `DASHAIN10` | Subtotal 640.00, discount 64.00, delivery 100.00, total 676.00, payment 676.00, stock 12 to 10, coupon used count 1 |

## Security review, 13 December 2026

### Holes found and closed

| # | Hole | Risk | Fix |
| --- | --- | --- | --- |
| 1 | eSewa callback checked the signature only when one was sent | Anyone could mark an order paid | The signature is now required and checked over `signed_field_names`; the product code and the amount are checked too |
| 2 | An owner could give the business a paid plan for free | Loss of plan income | The owner can pick a free plan only. A paid plan is set by a Super Admin on `/admin/businesses` |
| 3 | No limit on login tries | Password guessing | 5 tries per email and 20 per network in 10 minutes; message says when to try again |
| 4 | No limit on sign-up or store orders | Spam and fake orders | 5 sign-ups per network per hour; 10 orders per network and 5 per phone in 10 minutes |
| 5 | No security headers | Clickjacking, MIME tricks, no HSTS | Production sends HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` and a CSP that blocks embedding and foreign form posts. Dev sends none, so the preview panel keeps working |
| 6 | The Next.js version was advertised | Small help to an attacker | `poweredByHeader: false` |
| 7 | Payment start page could run for a paid order | Confusing double payment | It now sends a paid order back to the order page |
| 8 | Khalti customer email was always empty | Khalti rejects some orders | The email comes from the customer record |
| 9 | `safeSiteSetting` hid type errors | A bad JSON write could pass review | It uses `Prisma.InputJsonValue` now |

### Security test results

| Test | Result |
| --- | --- |
| eSewa callback with no signature | Redirect to the order page with `error=Bad signature`; no payment marked |
| eSewa callback with a wrong signature | Refused |
| eSewa callback with a good signature | Accepted |
| Six wrong logins for one email | Five tries answered, then "Too many login attempts. Try again in 10 minutes." |
| Rate limit window in the database | Three tries allowed in a three-try window, the fourth refused |
| Owner picks the paid Business plan | Refused with the payment message |
| Owner picks the free plan | Accepted |
| Security headers on a production build | All six headers present on `/` |
| Owner opens `/admin` | 307 to `/dashboard` |
| Signed-in user opens `/login` and `/register` | 307 to the dashboard |
| Tenant check on an unknown invoice id | 404 |

### Errors fixed

1. **Coupons did nothing.** A code could be made in the dashboard, but the cart
   had no field for it and the order ignored it. The cart now takes a code. The
   server checks the code, the date window, the minimum order and the use limit
   inside the order transaction, then stores the discount and adds one use.
2. **Fonepay did not save.** The storefront form had the tick box, but the save
   action dropped it, so the store never showed Fonepay.
3. **Delivery charge had no screen.** The order used the value, but an owner
   could not set it. The storefront settings now have delivery charge and free
   delivery above (NPR).
4. **Low-stock figure was wrong.** The dashboard counted every product at 5 or
   below. It now uses each product's own low-stock level.
5. **Part credit note put all goods back in stock.** Restock now works only with
   a full credit note, and only once. The invoice page says so.
6. **"Mark payment as received" had no error path.** A missing order threw an
   error page. It now shows a message, and it works only for a cash-on-delivery
   order.
7. **A return could point at another shop's order.** The order and the invoice
   are now checked against the business before the return is saved.
8. **Login could send a person to another site.** `next=//other-site.com` was
   accepted. Only a path on this site is used now.
9. **Two React lint errors.** The POS and the cart read device storage inside an
   effect in a way that React warns about. Both now run one step later.

## What passes

| Area | Check | Result |
| --- | --- | --- |
| Build | `npx tsc --noEmit`, `npm run build` | Pass, no errors |
| Public pages | `/`, `/features`, `/pricing`, `/about`, `/contact`, `/terms`, `/privacy`, `/pages/about` | 200 |
| Dashboard | 32 pages with an owner session | All 200 |
| Admin | 12 pages with a Super Admin session | All 200 |
| Storefront | home, cart, checkout, order page | 200, order placed |
| Login gate | `/dashboard` without a session | 307 to `/login` |
| Role gate | Owner opens `/admin` | 307 to `/dashboard` |
| Tenant gate | Owner opens a made-up invoice id | 404 |
| Invoice lock | Issued invoice edit and delete | Blocked by database trigger |
| POS sale | Sale of one item | Stock 3 to 2, ledger row written, print page correct |
| Oversell | Sale of 5 items with 2 in stock | Refused, no invoice made |
| Delivery | Order with NPR 100 delivery charge | Stored: 75 + 100 = 175, stock down 1 |
| VAT export | `/dashboard/reports/vat` | Real `.xlsx` file with three sheets |
| Subdomain | `slug.localhost:3000` | Rewrites to `/store/slug` |
| Print paper | 58 mm, 80 mm and A5 print URLs | 200, each with its own `@page` size |
| 404 | Any unknown path | Custom page, HTTP 404 |

## Problems found and fixed in this audit

1. **Delivery charge was never charged.** The cart and the order ignored
   `deliveryChargePaisa` and the free-delivery limit. Now the server adds the charge and
   stores it in `order.shippingPaisa`; the cart shows it.
2. **Orders could oversell stock.** The stock decrease had no guard. Now the check and the
   decrease are one statement (`updateMany` with `stockQty >= quantity`), so two orders
   cannot take the same last item.
3. **Orders did not write the stock ledger.** Placing an order and cancelling one now write
   `stock_movement` rows.
4. **Manual stock changes did not write the ledger.** Stock page changes and opening stock
   now write `stock_movement` rows with a note.
5. **Fonepay was missing from payment choices.** Added to the invoice payment form, the POS
   and the store checkout (with its store switch).
6. **A person could accept the same invite twice.** Now an existing member is reused and the
   invite is marked accepted.

## Workflow screens added after the audit

- `/dashboard/purchases` — supplier and purchase entry. Stock rises, a `PURCHASE` stock
  row is written, and the bill is in the purchase register for VAT.
- `/dashboard/expenses` — shop costs with category, method, VAT and date.
- `/dashboard/coupons` — create, stop and start discount codes.
- `/dashboard/reviews` — approve or hide customer reviews.
- `/dashboard/returns` — log a return, approve or reject it, then mark goods received
  (stock goes back with a `RETURN` ledger row) and refunded.
- `/dashboard/import` — import products and customers from Excel.
- Staff seats now count staff only, and accepting an invite checks the plan.
- A credit note that restocks now writes a `CREDIT_NOTE` stock row.

## Problems still open, by risk

### High
- **2FA is not switched on** for Owner and Super Admin. The `two_factor` table exists; the
  Better Auth plugin is not loaded and there is no enrolment screen.
- **Return requests can now be sent by customers from the store order page.** Staff still
  approve or reject them and mark goods received.
- **No password reset by email.** A user who forgets the password has no way back in.

### Closed since the last audit
- Login, sign-up and store orders are rate limited. See the security table above.
- The eSewa payment callback needs a good signature.
- Customers can request a return from the store order page.
- Category screens now exist for the dashboard and the store.

### Medium

- **`maxCustomers` is checked on the store only when a new customer is made.** An existing
  customer can still order, which is correct, but the message is easy to miss.
- **Credit note items always list every invoice line**, even for a part credit note. The
  amount is correct; the printed lines can mislead.
- **VAT on store prices is shown as included.** Store prices are treated as VAT inclusive;
  counter invoices add VAT on top. This difference needs a written business rule.
- **A store order page opens for anyone who knows its link.** The id is long and hard to
  guess, but the page shows the name, phone and address. A check code would be better.
- **The product page shows the exact stock count.** Say "in stock" only if the count is
  private business data.
- **Sign-up can leave a user without a shop** if the shop row fails after the account is
  made. The user then lands on the register page again.


### Low
- **Nepali and English switch is not built.** All screens are in English.
- **No product variants** (the table exists, but there is no screen yet). Category screens
  now exist (`/dashboard/categories` and the store chips).
- **Docker image, backup and restore scripts are written but not run** in this host.
- **Live eSewa, Khalti, Fonepay and SMS calls are untested** without merchant keys.

## Sign-off, 13 December 2026

Final run of the three checks, from a clean install of the lockfile:

| Command | Exit code | Result |
| --- | --- | --- |
| `npm ci` | 0 | Dependencies installed from `package-lock.json` |
| `npx prisma generate` | 0 | Client generated |
| `npx eslint .` | 0 | No errors, no warnings |
| `npx tsc --noEmit` | 0 | No type errors |
| `npm run build` | 0 | All routes built, no error line in the log |
| `npx next start` then `curl -I /` | 0 | Six security headers present |

Approved for the demo: every page answers, the money paths are protected,
and the remaining gaps are written down above. Not approved for live money
until the merchant keys are tested and the three High items are closed.

Test helpers used during the review were deleted. `scripts/` holds only
`pg.ts`, `backup.sh` and `restore.sh`.

## Launch blockers outside the code
- IRD e-billing approval (Electronic Billing Procedure 2082).
- Department of Commerce listing (online.doc.gov.np).
- Server in Nepal, and a tested restore of a real backup.
