# Nepal billing software market — research

Last checked: 14 December 2026. Sources are listed at the end. This page is
research, not legal or tax advice. Confirm your own case with your tax office.

## 1. The rules that shape the product

| Rule | What it means for our app | Source |
| --- | --- | --- |
| IRD Electronic Invoice Procedure, 2074 (4th amendment) | The software must be enlisted with IRD. Our product needs enlistment before it can print a lawful tax invoice. | IRD procedure |
| Permission per business | Each business applies to its own tax office in Annex 3 format. We must supply an Annex 2 approval letter. | Clause 4 |
| CBMS real-time sync | Named businesses must send each invoice and each credit note to IRD through a web API as it is issued. | Clause 6(12) |
| Nothing is deleted | A wrong invoice is cancelled with a reason and stays in a list of cancelled invoices. Data is never deleted. | Clause 6 |
| One invoice series per fiscal year | Numbers run in order inside each fiscal year, one series. | Clause 6(4) |
| Reprint is marked | The first print is the original. Each reprint says "Copy of Original" and stores the print count. | Clause 6(5) |
| Audit log per user | Every record shows the entry date, time, validity and the user. The log must print. | Clause 6(3), 6(8) |
| Annex 6 formats | Tax Invoice, Abbreviated Tax Invoice, and income-tax-only Invoice. | Annex 6 |
| Export | Tables must export to Excel or XML, and to PDF. | Clause 6(10) |
| Backup by an authorised user | The user can back up the database and the log archive. | Clause 6(11) |
| Server in Nepal | For cloud use the server must sit in Nepal, and IRD must have access. A rented server needs a three-party agreement filed with IRD. | Clause 7 |

### Thresholds (FY 2083/84)

| Obligation | Line |
| --- | --- |
| VAT registration | Above NPR 50 lakh a year for goods, NPR 30 lakh for services and mixed |
| Compulsory e-billing and CBMS, general | Above NPR 20 crore (IRD notice, 17 April 2026) |
| CBMS announced in the budget | Above NPR 10 crore, for firms that already e-bill |
| Hotels, restaurants, canteens, ISPs | Above NPR 5 crore |
| Department stores, marts, flooring, furnishing | Above NPR 10 crore |
| Cinema halls, listed liquor and tobacco producers | Named in the notice |

Below these lines a paper bill book is still legal. A business may also use
IRD-listed software with its tax office's permission. Bills printed from Excel
or Word do not count.

### Money rules that the code must handle

- VAT is 13% on most supplies. A new 5% rate applies to ride-sharing fares and
  household electricity above 50 units a month. Zero-rated goods exist too.
- Digital payment discount: a buyer who pays by QR, card, wallet or mobile
  banking gets 10% of the VAT back, applied at billing. This makes the payment
  method a field that changes the total.
- Abbreviated invoice is allowed for retail sales up to NPR 10,000.
- Credit notes must name the original bill number and date, give a reason and
  show the VAT adjusted.
- Records are kept for 6 years.
- A VAT return filed on time can be corrected within 7 days.

### Fines that a weak product can cause

| Breach | Fine |
| --- | --- |
| Software that can delete or alter bills | NPR 5,00,000 |
| Other e-billing breaches by an e-billing taxpayer | NPR 1,00,000 |
| No invoice issued | NPR 10,000 each time |
| Late VAT return | 0.05% of tax per day, or NPR 1,000 per period, whichever is higher |
| Fake billing | 50% of bill value, or up to 6 months in jail, or both |

## 2. Who we sell to

| Segment | What they need most | Fit for us |
| --- | --- | --- |
| Kirana, mart and general store | Fast counter, barcode, stock, udharo, one bill in 30 seconds | Strong |
| Pharmacy and medical store | Batch and expiry, low-stock alarm, VAT bill | Partly, no batch table yet |
| Hardware, paint and furnishing | Long catalogue, credit sales with PAN, delivery | Strong |
| Restaurant and cafe | Table, kitchen ticket, split bill, offline till | Weak, no table or KOT screen |
| Wholesale and distribution | Van route, price tiers, scheme, purchase book | Partly, no price tiers |
| Service and consultancy | Simple invoice, recurring bill, PAN, no stock | Strong |
| Online seller and Facebook shop | Store page, courier, prepaid wallet | Strong, store is built |

Most of the money is in the small shop and the wholesaler. They do not want
full accounting. They want a bill that IRD accepts, stock that stays right, and
a khata that staff can read.

## 3. What competitors charge (published prices, mid to late 2026)

| Product | Price a year | Notes |
| --- | --- | --- |
| Nepal E-Billing | NPR 12,000 / 18,000 / 25,000 + VAT | 5,000 / 8,000 / 20,000 transactions, up to 3 users, NFRS chart of accounts |
| Tigg | NPR 15,000 / 20,000 / 32,000 | Accounting first, unlimited users, 30,000 / 50,000 / 2,00,000 transactions |
| BUSY Saffron eBilling | From NPR 14,500 | Windows desktop, partner network for setup |
| Chautari | NPR 3,499 a month + VAT (Growth) | Restaurant and hotel focus, offline till, KOT, eSewa and Khalti |
| Saral Billing (CNC Nepal) | On request | Import costing, SMS and mail, barcode generator |
| Bardibas Retail OS | On request, per shop | IRD listed, real-time CBMS, POS plus accounts |
| Swastik, Sajilo, BRAccount | On request | Local setup and support |

The IRD enlistment register runs to about 702 entries from about 394 vendor
PANs. The market is crowded, so the price is not the only gate. Trust, local
support and a working CBMS test report win the deal.

Common plan shape in the market: a low yearly fee, a transaction cap, a user
cap, and VAT handled by the vendor within an hour.

## 4. Where our product wins and where it loses

Wins:

- Bill, stock, udharo, online store and reports in one login. Most rivals sell
  the store as a separate product.
- Multi-tenant from the first line of code. One install serves many shops, so
  support cost per shop is low.
- Bikram Sambat dates, 58 mm and 80 mm thermal print, A4 and A5, barcode, and
  amount in words are already built.
- Invoice lock sits in a database trigger, not only in app code. That answers
  clause 6(2) with proof, and it avoids the NPR 5,00,000 fine.

Loses today:

- No CBMS connection. This is the one feature that decides a sale above the
  turnover line. Our own app cannot be enlisted without it.
- No 5% VAT rate, no digital-payment VAT discount, no HS code on the line.
- No abbreviated invoice format, no debit note, no print counter stored.
- No Nepali screen language. Shop staff in most towns read Nepali first.
- No batch and expiry, so pharmacy and some grocery chains are out.
- No offline-first till on Android. The browser queue helps, but a shop with a
  weak line wants a till that never stops.
- Server must be in Nepal for cloud use. Hosting abroad blocks enlistment.

## 5. What to build next, in order

1. CBMS client: queue table, send invoice and credit note, store the IRD reply,
   a test-server switch, and a sync status screen.
2. Multi-rate VAT: 0%, 5%, 13% per line, plus the 10% digital-payment discount.
3. Print count and true cancel: store the count, print "Copy of Original (n)",
   cancel with a reason, and a cancelled-invoice report.
4. Annex 6 print formats and the sales book, purchase book and note books.
5. PDF export next to the Excel export, and a full backup button for owners.
6. Nepali labels with an English switch.
7. Batch and expiry fields for pharmacy.
8. Offline till with local stock and a sync that keeps the invoice order.
9. Price tiers and schemes for wholesale.
10. Server and data-store agreement in Nepal, plus the IRD enlistment file.

## 6. Price idea

| Plan | Price a year, NPR | Limit |
| --- | --- | --- |
| Free | 0 | 100 invoices a month, 1 staff, no store |
| Pro | 17,988 (1,499 a month) | 1 shop, 5 staff, store, CBMS |
| Business | 41,988 (3,499 a month) | Many shops, no staff cap, CBMS, SMS, own domain |

This sits beside Tigg and Nepal E-Billing, and above Chautari only for
restaurants. Yearly billing with two months free matches the market habit.

## 7. Go-to-market notes

- Sell through accountants and tax agents. They file the Annex 3 application.
- Offer free migration from the paper bill book and from Tally exports.
- Publish the CBMS test report. Buyers ask for it.
- Keep a Nepali user manual and a help page inside the app. Clause 6 asks for it.
- Run a partner scheme for local IT shops, as BUSY does.
- Expect a walk-in trial: the owner wants a bill printed in ten minutes.

## Sources

- IRD Electronic Invoice Procedure 2074 (4th amendment):
  https://ird.gov.np/content/5490/tax-laws-16910453028/
- IRD CBMS notice, 4 Baishakh 2083: https://ird.gov.np/content/13488/cbms-notice-01-04/
- VAT Rules 2053: https://ird.gov.np/content/13412/value-added-tax-rules--2053--with-twenty-seventh/
- Plain guide to the IRD clauses, 8 December 2026:
  https://shashikantshah.com.np/blog/billing-software-nepal-ird-rules
- Thresholds, invoice fields and fines, 19 October 2026:
  https://wilson.com.np/nepal-vat-e-billing-guide
- Enlistment register size: https://wilson.com.np/ird-approved-billing-software-list-in-nepal
- Tally e-Billing Nepal: https://help.tallysolutions.com/tally-e-billing-nepal-edition
- Nepal E-Billing plans: https://nepalebilling.com/plans
- Tigg prices: https://tiggapp.com/pricing
- BUSY price guide: https://busysoftwarenepal.com/ird-approved-billing-software-price-nepal
- Product compare, 21 July 2026: https://bardibasdigital.com/best-billing-software-nepal
- Compare list, 15 November 2026: https://www.billtize.com/blog/best-billing-software-in-nepal-comparison-guide
- Chautari: https://chautariapp.com/
- Saral Billing: https://tallynepal.com.np/
