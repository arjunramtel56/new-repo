# Competitor analysis for the User Panel and Admin Panel

Date: 17 December 2026.
Purpose: check what similar billing/POS and SaaS products offer before building
panel features. Sources are public vendor and government pages. Feature lists
are what the vendors publish, not independent tests.

## 1. Direct Nepali comparators

| Product | Published features | What to learn |
| --- | --- | --- |
| [IMS POS](https://imssoftware.com.np/product/ims-pos-managment) | Billing, cash, inventory, finance, multi-terminal and multi-warehouse, barcode, VAT, wholesale/retail bills, hold bill, multiple payment modes, IRD reports. | Strong POS benchmark. Hold bill and multi-branch are real local expectations later. |
| [Nepalebilling](https://nepalebilling.com/) | IRD-oriented VAT billing, quotations, credit notes, A4/A5/thermal print, inventory, purchase orders, VAT books, invoice API. | Integration API is a competitor feature. We do not need it yet. |
| [KhataIN Business](https://business.khatain.com/) | Billing, stock, VAT-return preparation, BS dates, PAN/VAT, daily backup, trial and yearly price. | Local expectation: BS dates, backup, simple pricing. |
| [Billing Nepal](https://billingnepal.com/) | Web billing and accounting, VAT/PAN, BS and AD, gapless numbering, multi-warehouse, multiple companies, dashboard of sales/purchases/receipts/payments. | Closest to our dashboard. Multiple companies (multi-shop switch) matters locally. |
| [Kuver Books](https://kuverbooks.com/) | One sale updates stock, VAT, payments and the online store; POS, invoices, reports. | Closest to our "POS + store share one stock" promise. |
| [Blanxer Billing](https://www.blanxer.com/billing-software-nepal) | Counter and online orders in shared sales and customer records, stock updates, Fonepay/cash reconciliation. | Validates the shared online + counter model. |
| [DBS+](https://dbs.rosia.one/) | Order pipeline, VAT invoice types, stock across channels or branches, dashboards for orders, invoices, receivables, payables, collections, customer/vendor balances. | Good benchmark for owner visibility and receivables. |
| [Tally e-Billing Nepal](https://help.tallysolutions.com/tally-e-billing-nepal-edition) | IRD invoices, CBMS sync for eligible users, returns, inventory, reports, user security, backups. | Compliance and audit benchmark. CBMS is a must for larger VAT users. |
| [KinMol](https://kinmol.com/) | POS, stock, accounting, staff roles, payroll, online orders, digital payments, reports. | Broad suite. We should not copy payroll or every module. |
| [Mukti POS](https://muktilabs.com/pos) | Browser POS, offline, stock, customer credit, register close, reports, BS/AD dates, branch roles. Online wallet payments and e-invoice listed as "coming soon". | Honest labelling of "coming soon". Our docs should do the same. |

Local names **Nepbill, Business Sansar and Subidha** appear in the market but no
current primary feature page was found. Treat them as leads, not evidence.

## 2. South Asian and SMB billing SaaS

| Product | Relevant features | What to borrow |
| --- | --- | --- |
| [Vyapar](https://vyaparapp.in/free/billing-and-accounting-software) | Invoicing, receivables/payables, stock, reports, role-based access (biller, accountant, stock keeper) ([roles](https://vyaparapp.in/videos/user-roles-and-permissions)). | Simple role names tied to tasks, not a complex permission grid. |
| [myBillBook](https://mybillbook.in/s/features) | Billing, POS, inventory, reports, guided setup ([setup guide](https://knowledge.mybillbook.in/en/articles/8812717-quick-setup-guide)), payment reminders ([reminders](https://mybillbook.in/s/features/payment-reminders)). | Onboarding checklist: profile → invoice setup → items/customers → opening stock → first bill. Reminders later. |
| [Khatabook](https://khatabook.com/) | Customer ledgers, reminders by SMS, call or WhatsApp ([help](https://khatabook.com/help/en-us/category/Y-swsBAAAB0AwCe7)). | Udharo ledger and reminders are core for Nepali shops. |
| [Zoho Books](https://www.zoho.com/us/books/help/getting-started/zoho-books.html) | Dashboard with receivables, payables, cash flow; invoice status and payments; reminders; reports; users and roles. | Clear invoice states and a small set of strong reports. |
| [Refrens](https://www.refrens.com/cloud-billing-software) | Invoices, recurring invoices, partial payments, receipts, ageing, reminders, document types. | Convert quote/order to invoice later. |
| [Invoicera](https://support.invoicera.com/en/article/getting-started-with-the-overview-module-1kpp0pb) | Overview widgets, ageing, collection trends; staff roles; client portal ([portal](https://www.invoicera.com/billing/client-portal)). | Client portal is a reference for a future store-customer login. |

### Expected owner dashboard (from all comparators)

1. What sold today, this week and this month.
2. What money is due: unpaid invoices, overdue, recent collections.
3. What needs action: low stock, unpaid bills, new online orders, returns,
   failed payments.
4. Who did what: staff activity and sensitive actions.
5. How the store is doing, if ecommerce is on.

Treat simple reminders, statements, exports, staff roles and recent activity as
expected. Custom dashboards, forecasting, multi-step approvals and bank
reconciliation are optional.

## 3. B2B SaaS Super Admin patterns

Benchmarks: [Stripe dashboard basics](https://docs.stripe.com/dashboard/basics),
[Stripe team access](https://docs.stripe.com/get-started/account/orgs/team),
[Shopify Partner Dashboard](https://help.shopify.com/en/partners/manage-account/dashboard),
[Shopify activity logs](https://help.shopify.com/en/manual/shopify-admin/activity-logs),
[Paddle subscription reports](https://developer.paddle.com/build/reports/subscriptions),
[Paddle access provisioning](https://developer.paddle.com/build/subscriptions/provision-access-webhooks).

| Area | Common pattern | Small first step for us |
| --- | --- | --- |
| Tenant directory | Search and open a tenant; see subscription, invoices, activity | Search, filter and a tenant detail page |
| Plans | Plan catalogue, explicit limits, enforced in product | Already have plans and limits; add plan request flow |
| Billing status | Active, trial, past due, cancelled, next renewal | Show plan dates and history; SaaS invoices later |
| Team access | Admin roles (support, billing, engineering) | One `support` admin role later; keep `super_admin` now |
| Audit trail | Actor, time, action, resource, exportable | Log every admin action, add filters and export |
| Support | Ticket status and notes visible to the tenant | Support tickets table and thread |
| Announcements | Banner or in-app message for changes/downtime | Simple announcement stored as notification |
| Health | Failed jobs, integrations, backups | Show `/api/health` result and last backup info later |
| Impersonation | Restricted, reason required, logged | Do not build now |

### Minimum viable Super Admin

Tenant search and detail, plan and status controls, support history, privileged
action audit log, basic system health. Add usage analytics and bulk
announcements after there are enough tenants to need them.

## 4. Customer portal and support patterns

- Expected in a B2B portal: profile and billing contact, plan and renewal,
  SaaS invoices/receipts, team, notifications, support request and history
  ([Stripe customer portal](https://docs.stripe.com/customer-management?platform=billing),
  [Zoho Books portal](https://www.zoho.com/us/books/help/customer-portal)).
- Support can start as a form plus a shared queue, not a full helpdesk.
  Capture tenant, user, page, type, severity. Status: open, waiting on
  customer, resolved. Keep internal notes apart from customer replies
  ([Zoho Desk tickets](https://help.zoho.com/portal/en/kb/desk/faqs/tickets/articles/faqs-on-tickets-management)).
- Email or WhatsApp plus a simple in-app ticket box fits the Nepali market.
  Complex routing, SLAs and community forums are overkill now.

## 5. Nepal compliance points that shape the panels

- VAT Act section 14A allows electronic invoices with IRD approval and CBMS
  connection:
  [IRD VAT Act PDF](https://www.ird.gov.np/public/pdf/116345766.pdf).
  IRD notice on electronic invoicing and CBMS:
  [ird.gov.np notice](https://ird.gov.np/content/13488/cbms-notice-01-04/).
  Thresholds change, so check the current notice. Do not claim "IRD approved"
  or "CBMS compliant" in the UI or marketing until it is true and current.
- BS dates, fiscal-year numbering and VAT/PAN are local expectations
  (KhataIN, Billing Nepal, Mukti POS pages above).
- E-commerce businesses must show identity and contact details:
  [Electronic Commerce Act 2081](https://giwmscdnone.gov.np/media/files/E-Commerce%20Act%2C%202081_yr7k9o5.pdf?v=20261217044635).
  Our store footer already shows PAN, VAT number, listing number and grievance
  contact. Keep that, and test that they show when filled.
- Translation and local date correctness matter more than extra modules for
  Nepali users.

## 6. What to build first and what to skip

**Build early (common and expected):**
tenant isolation, onboarding checklist, profile/account, notifications, support
requests, owner overview, staff roles and activity, simple subscription and
plan request flow, admin tenant search and detail, searchable tables, honest
capacity messaging.

**Our differentiator to keep:**
one sale record shared by POS, stock, VAT invoice and online store, with a
self-serve storefront per business. Most local rivals sell billing or POS; few
combine a tenant subdomain store with the same stock and a SaaS operator
console. Keep that promise strong and truthful.

**Do not build now:**
full accounting suite (balance sheet, trial balance), document verification
workflow, AI assistant, full helpdesk with SLAs, custom dashboard builder,
automatic metered billing, unrestricted impersonation, marketplace
integrations.

**Later:**
CBMS connection, store customer login, delivery zones, store search and
categories, SaaS online payment, multi-branch stock transfer, WhatsApp/SMS
reminders.
