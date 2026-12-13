# Reactify Billing System — Plan (Phase 0)

Stack: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + PostgreSQL + Prisma 7 + Better Auth.

Money is stored as integer **paisa** (NPR 1 = 100 paisa). No floats.
All timestamps are stored in UTC. The UI renders them in `Asia/Kathmandu` (UTC+5:45).

Tenant = Better Auth `organization` model. Every business table has `businessId` and every query filters on it.
Issued invoices are locked in the service layer and by a PostgreSQL trigger.

---

## 1. Folder structure

```
reactify-billing/
├─ app/
│  ├─ layout.tsx  globals.css
│  ├─ (public)/                  # no login needed
│  │  ├─ page.tsx                # landing: banners, menus, sections (from DB)
│  │  ├─ pricing/page.tsx        # plans from DB
│  │  └─ pages/[slug]/page.tsx   # CMS pages
│  ├─ (auth)/
│  │  ├─ login/page.tsx
│  │  ├─ register/page.tsx       # creates user + business
│  │  └─ invite/[id]/page.tsx
│  ├─ dashboard/                 # business panel, session + member required
│  │  ├─ layout.tsx              # sidebar, business switcher, mode guards
│  │  ├─ page.tsx
│  │  ├─ invoices/{page,new,[id]}/page.tsx
│  │  ├─ credit-notes/page.tsx
│  │  ├─ payments/page.tsx
│  │  ├─ reports/page.tsx
│  │  ├─ products/page.tsx
│  │  ├─ stock/page.tsx
│  │  ├─ customers/page.tsx
│  │  ├─ orders/{page,[id]}/page.tsx
│  │  └─ settings/{business,team,storefront,plan}/page.tsx
│  ├─ admin/                     # Super Admin only
│  │  ├─ layout.tsx  page.tsx
│  │  ├─ plans/page.tsx
│  │  ├─ businesses/page.tsx
│  │  ├─ website/{settings,banners,menus,pages}/page.tsx
│  │  └─ audit/page.tsx
│  ├─ store/[slug]/              # public storefront
│  │  ├─ page.tsx  product/[id]/page.tsx
│  │  ├─ cart/page.tsx  checkout/page.tsx
│  │  └─ order/[id]/page.tsx
│  └─ api/
│     ├─ auth/[...all]/route.ts  # Better Auth handler
│     └─ payments/
│        ├─ esewa/{initiate,callback}/route.ts
│        └─ khalti/{initiate,callback}/route.ts
├─ components/
│  ├─ ui/                        # shadcn/ui
│  ├─ layout/                    # sidebar, topbar, business switcher
│  ├─ billing/                   # invoice form, tables, totals
│  ├─ store/                     # product card, cart, checkout
│  ├─ marketing/                 # banner, menu, pricing cards
│  └─ admin/                     # plan editor, page editor
├─ lib/
│  ├─ db.ts                      # PrismaClient + @prisma/adapter-pg
│  ├─ auth.ts  auth-client.ts    # Better Auth
│  ├─ tenant.ts  rbac.ts         # tenant + role guards
│  ├─ limits.ts                  # plan limits, server side
│  ├─ money.ts  vat.ts  datetime.ts  numbering.ts
│  ├─ payments/{esewa,khalti}.ts
│  ├─ validators/                # zod schemas
│  └─ generated/prisma/          # Prisma 7 output (gitignored)
├─ actions/                      # server actions ("use server")
│  ├─ auth.ts  business.ts  invoice.ts  payment.ts
│  ├─ credit-note.ts  product.ts  customer.ts
│  ├─ order.ts  checkout.ts  plan.ts  cms.ts
├─ hooks/
├─ public/
├─ prisma/
│  ├─ schema.prisma
│  ├─ seed.ts                    # plans, super admin, demo business
│  └─ migrations/                # includes invoice-lock trigger SQL
├─ proxy.ts                      # Next.js 16 redirect by session and role
├─ prisma.config.ts              # Prisma 7 config: datasource url + seed
├─ next.config.ts  tsconfig.json  package.json
└─ .env                          # DATABASE_URL, BETTER_AUTH_SECRET, keys
```

`proxy.ts` replaces `middleware.ts` in Next.js 16. It checks the session cookie and sends `/dashboard` to `/login` and `/admin` to `/login` when the user is not a Super Admin.

### Role matrix

| Action | Super Admin | Owner | Staff | Customer |
| --- | --- | --- | --- | --- |
| Edit landing page, banners, menus, pages, plans | yes | no | no | no |
| Edit business settings, plan, team | no | yes | no | no |
| Invoices, payments, credit notes, products, stock | no | yes | yes | no |
| See own invoices/orders | no | yes | yes | own only |

### Plan enforcement (server only)

`lib/plan-limits.ts` runs inside every create action:
`maxStaff`, `maxProducts`, `maxCustomers`, `maxInvoicesPerMonth`, `allowBilling`, `allowEcommerce`.
The UI hides buttons, but the server is the gate.

### Invoice lock

1. `issueInvoice` sets `status = ISSUED`, `issuedAt`, immutable snapshot of VAT rate and totals.
2. Update/delete actions reject any invoice that is not `DRAFT`.
3. Migration adds a trigger that raises an error on `UPDATE`/`DELETE` of an issued invoice row.
4. Corrections happen only through credit notes.

---

## 2. Database schema (Prisma 7)

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// ---------- enums ----------
enum BusinessMode   { BILLING ECOMMERCE BOTH }
enum MemberRole     { OWNER STAFF CUSTOMER }
enum InvoiceStatus  { DRAFT ISSUED PARTIALLY_PAID PAID CREDITED }
enum PaymentMethod  { CASH ESEWA KHALTI BANK CARD }
enum PaymentStatus  { PENDING PAID FAILED REFUNDED }
enum OrderStatus    { PENDING CONFIRMED PACKED SHIPPED COMPLETED CANCELLED }
enum DocType        { INVOICE CREDIT_NOTE ORDER }
enum PlanInterval   { MONTH YEAR }

// ---------- Better Auth ----------
model User {
  id            String    @id
  name          String
  email         String    @unique
  emailVerified Boolean   @default(false)
  image         String?
  role          String    @default("user") // "user" | "super_admin"
  banned        Boolean?  @default(false)
  banReason     String?
  banExpires    DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  sessions      Session[]
  accounts      Account[]
  members       Member[]
  invitations   Invitation[]
  invoicesMade  Invoice[]      @relation("InvoiceCreator")
  paymentsMade  Payment[]      @relation("PaymentCreator")
  creditNotes   CreditNote[]   @relation("CreditNoteCreator")
  customerOf    Customer[]
  auditLogs     AuditLog[]

  @@map("user")
}

model Session {
  id                   String   @id
  expiresAt            DateTime
  token                String   @unique
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt
  ipAddress            String?
  userAgent            String?
  userId               String
  activeOrganizationId String?
  impersonatedBy       String?
  user                 User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("session")
}

model Account {
  id                    String    @id
  accountId             String
  providerId            String
  userId                String
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@map("account")
}

model Verification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@index([identifier])
  @@map("verification")
}

// Business = Better Auth organization
model Organization {
  id            String       @id
  name          String
  slug          String       @unique
  logo          String?
  createdAt     DateTime     @default(now())

  // business profile
  businessType  BusinessMode @default(BOTH)
  panNumber     String?
  vatRegistered Boolean      @default(false)
  phone         String?
  address       String?
  isSuspended   Boolean      @default(false)

  // plan
  planId        String?
  planStartedAt DateTime?
  planEndsAt    DateTime?

  plan          Plan?        @relation(fields: [planId], references: [id], onDelete: SetNull)
  members       Member[]
  invitations   Invitation[]
  products      Product[]
  customers     Customer[]
  invoices      Invoice[]
  payments      Payment[]
  creditNotes   CreditNote[]
  orders        Order[]
  counters      DocumentCounter[]
  storefront    Storefront?
  auditLogs     AuditLog[]

  @@map("organization")
}

model Member {
  id             String     @id
  organizationId String
  userId         String
  role           MemberRole @default(STAFF)
  createdAt      DateTime   @default(now())
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  user           User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([organizationId, userId])
  @@index([userId])
  @@map("member")
}

model Invitation {
  id             String     @id
  organizationId String
  email          String
  role           MemberRole @default(STAFF)
  status         String     @default("pending")
  expiresAt      DateTime
  inviterId      String
  createdAt      DateTime   @default(now())
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  inviter        User       @relation(fields: [inviterId], references: [id], onDelete: Cascade)

  @@index([organizationId])
  @@map("invitation")
}

// ---------- plans (admin editable) ----------
model Plan {
  id                   String       @id @default(cuid())
  slug                 String       @unique
  name                 String
  description          String?
  pricePaisa           Int          @default(0)  // NPR 0 = Free
  interval             PlanInterval @default(MONTH)
  featureList          String[]     @default([])
  maxStaff             Int          @default(1)
  maxProducts          Int          @default(20)
  maxCustomers         Int          @default(50)
  maxInvoicesPerMonth  Int          @default(20)
  allowBilling         Boolean      @default(true)
  allowEcommerce       Boolean      @default(false)
  isActive             Boolean      @default(true)
  sortOrder            Int          @default(0)
  createdAt            DateTime     @default(now())
  updatedAt            DateTime     @updatedAt
  organizations        Organization[]

  @@map("plan")
}

// ---------- shared catalog ----------
model Product {
  id          String   @id @default(cuid())
  businessId  String
  sku         String
  name        String
  description String?
  imageUrl    String?
  pricePaisa  Int
  costPaisa   Int?
  stockQty    Decimal  @default(0) @db.Decimal(12, 3)
  lowStockAt  Decimal? @db.Decimal(12, 3)
  trackStock  Boolean  @default(true)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  business    Organization  @relation(fields: [businessId], references: [id], onDelete: Cascade)
  invoiceItems InvoiceItem[]
  creditItems  CreditNoteItem[]
  orderItems   OrderItem[]

  @@unique([businessId, sku])
  @@index([businessId, name])
  @@map("product")
}

model Customer {
  id         String   @id @default(cuid())
  businessId String
  name       String
  email      String?
  phone      String?
  panNumber  String?
  address    String?
  userId     String?  // storefront account
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  business   Organization @relation(fields: [businessId], references: [id], onDelete: Cascade)
  user       User?        @relation(fields: [userId], references: [id], onDelete: SetNull)
  invoices   Invoice[]
  orders     Order[]

  @@index([businessId, phone])
  @@map("customer")
}

// ---------- billing ----------
model Invoice {
  id             String        @id @default(cuid())
  businessId     String
  customerId     String?
  number         String        // INV-2082-0001, per business
  status         InvoiceStatus @default(DRAFT)
  issuedAt       DateTime?
  dueDate        DateTime?
  vatRateBp      Int           @default(0)
  subtotalPaisa  Int           @default(0)
  discountPaisa  Int           @default(0)
  taxablePaisa   Int           @default(0)
  vatPaisa       Int           @default(0)
  totalPaisa     Int           @default(0)
  paidPaisa      Int           @default(0)
  notes          String?
  createdById    String
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  business       Organization  @relation(fields: [businessId], references: [id], onDelete: Cascade)
  customer       Customer?     @relation(fields: [customerId], references: [id], onDelete: SetNull)
  createdBy      User          @relation("InvoiceCreator", fields: [createdById], references: [id])
  items          InvoiceItem[]
  payments       Payment[]
  creditNotes    CreditNote[]

  @@unique([businessId, number])
  @@index([businessId, status, issuedAt])
  @@map("invoice")
}

model InvoiceItem {
  id            String  @id @default(cuid())
  invoiceId     String
  productId     String?
  description   String
  quantity      Decimal @db.Decimal(12, 3)
  unitPricePaisa Int
  discountPaisa Int     @default(0)
  taxRateBp     Int     @default(0)
  lineTotalPaisa Int
  invoice       Invoice @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  product       Product? @relation(fields: [productId], references: [id], onDelete: SetNull)

  @@index([invoiceId])
  @@map("invoice_item")
}

model Payment {
  id           String        @id @default(cuid())
  businessId   String
  invoiceId    String?
  orderId      String?
  method       PaymentMethod
  status       PaymentStatus @default(PAID)
  amountPaisa  Int
  reference    String?       // eSewa / Khalti txn id
  rawPayload   Json?
  paidAt       DateTime      @default(now())
  createdById  String?
  createdAt    DateTime      @default(now())
  business     Organization  @relation(fields: [businessId], references: [id], onDelete: Cascade)
  invoice      Invoice?      @relation(fields: [invoiceId], references: [id], onDelete: Restrict)
  order        Order?        @relation(fields: [orderId], references: [id], onDelete: SetNull)
  createdBy    User?         @relation("PaymentCreator", fields: [createdById], references: [id])

  @@index([businessId, paidAt])
  @@index([invoiceId])
  @@index([orderId])
  @@map("payment")
}

model CreditNote {
  id            String   @id @default(cuid())
  businessId    String
  invoiceId     String
  number        String   // CN-2082-0001
  reason        String
  amountPaisa   Int
  restocked     Boolean  @default(false)
  issuedAt      DateTime @default(now())
  createdById   String
  business      Organization @relation(fields: [businessId], references: [id], onDelete: Cascade)
  invoice       Invoice      @relation(fields: [invoiceId], references: [id], onDelete: Restrict)
  createdBy     User         @relation("CreditNoteCreator", fields: [createdById], references: [id])
  items         CreditNoteItem[]

  @@unique([businessId, number])
  @@index([businessId, issuedAt])
  @@map("credit_note")
}

model CreditNoteItem {
  id           String  @id @default(cuid())
  creditNoteId String
  productId    String?
  description  String
  quantity     Decimal @db.Decimal(12, 3)
  unitPricePaisa Int
  amountPaisa  Int
  creditNote   CreditNote @relation(fields: [creditNoteId], references: [id], onDelete: Cascade)
  product      Product?   @relation(fields: [productId], references: [id], onDelete: SetNull)

  @@index([creditNoteId])
  @@map("credit_note_item")
}

model DocumentCounter {
  id          String  @id @default(cuid())
  businessId  String
  type        DocType
  fiscalYear  String  // "2082"
  lastNumber  Int     @default(0)
  business    Organization @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@unique([businessId, type, fiscalYear])
  @@map("document_counter")
}

// ---------- e-commerce ----------
model Order {
  id             String      @id @default(cuid())
  businessId     String
  customerId     String?
  number         String      // ORD-0001
  status         OrderStatus @default(PENDING)
  paymentMethod  PaymentMethod
  subtotalPaisa  Int         @default(0)
  discountPaisa  Int         @default(0)
  shippingPaisa  Int         @default(0)
  vatPaisa       Int         @default(0)
  totalPaisa     Int         @default(0)
  shipName       String
  shipPhone      String
  shipAddress    String
  notes          String?
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt
  business       Organization @relation(fields: [businessId], references: [id], onDelete: Cascade)
  customer       Customer?    @relation(fields: [customerId], references: [id], onDelete: SetNull)
  items          OrderItem[]
  payments       Payment[]

  @@unique([businessId, number])
  @@index([businessId, status, createdAt])
  @@map("order")
}

model OrderItem {
  id            String  @id @default(cuid())
  orderId       String
  productId     String?
  name          String
  quantity      Decimal @db.Decimal(12, 3)
  unitPricePaisa Int
  lineTotalPaisa Int
  order         Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product       Product? @relation(fields: [productId], references: [id], onDelete: SetNull)

  @@index([orderId])
  @@map("order_item")
}

model Storefront {
  id            String   @id @default(cuid())
  businessId    String   @unique
  tagline       String?
  about         String?
  bannerUrl     String?
  phone         String?
  address       String?
  codEnabled    Boolean  @default(true)
  esewaEnabled  Boolean  @default(false)
  khaltiEnabled Boolean  @default(false)
  isPublished   Boolean  @default(false)
  updatedAt     DateTime @updatedAt
  business      Organization @relation(fields: [businessId], references: [id], onDelete: Cascade)

  @@map("storefront")
}

// ---------- website CMS (Super Admin) ----------
model SiteSetting {
  key       String   @id
  value     Json
  updatedAt DateTime @updatedAt

  @@map("site_setting")
}

model Banner {
  id        String    @id @default(cuid())
  title     String
  subtitle  String?
  imageUrl  String?
  ctaLabel  String?
  ctaUrl    String?
  sortOrder Int       @default(0)
  isActive  Boolean   @default(true)
  startsAt  DateTime?
  endsAt    DateTime?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  @@map("banner")
}

model Menu {
  id        String     @id @default(cuid())
  key       String     @unique // "header" | "footer"
  label     String
  items     MenuItem[]

  @@map("menu")
}

model MenuItem {
  id        String  @id @default(cuid())
  menuId    String
  label     String
  url       String
  sortOrder Int     @default(0)
  parentId  String?
  menu      Menu    @relation(fields: [menuId], references: [id], onDelete: Cascade)
  parent    MenuItem?  @relation("MenuChildren", fields: [parentId], references: [id], onDelete: Cascade)
  children  MenuItem[] @relation("MenuChildren")

  @@index([menuId, sortOrder])
  @@map("menu_item")
}

model Page {
  id             String   @id @default(cuid())
  slug           String   @unique
  title          String
  body           String   // rich text / markdown
  seoTitle       String?
  seoDescription String?
  isPublished    Boolean  @default(false)
  updatedAt      DateTime @updatedAt
  createdAt      DateTime @default(now())

  @@map("page")
}

// ---------- audit ----------
model AuditLog {
  id         String   @id @default(cuid())
  businessId String?
  actorId    String?
  action     String
  entity     String
  entityId   String?
  meta       Json?
  createdAt  DateTime @default(now())
  business   Organization? @relation(fields: [businessId], references: [id], onDelete: SetNull)
  actor      User?        @relation(fields: [actorId], references: [id], onDelete: SetNull)

  @@index([businessId, createdAt])
  @@map("audit_log")
}
```

### Database-level rules

- Every business table carries `businessId` with `@@index`, and every server action resolves the tenant from the session member record, never from a client-supplied id alone.
- `invoice`, `credit_note` and `order` numbers are unique per business and allocated inside a transaction with `DocumentCounter`.
- VAT is snapshotted (`vatRateBp`) on the invoice and on each line, so later rate changes never alter issued documents.
- Migration SQL adds `BEFORE UPDATE OR DELETE ON invoice` trigger: raise if `OLD.status <> 'DRAFT'`.

---

## Build phases

1. **Foundation** — scaffold, Prisma 7 + Postgres, Better Auth, tenant/role guards, shadcn layout.
2. **Billing** — products, stock, customers, invoices with PAN/VAT/discounts, payments, credit notes, reports, invoice lock.
3. **Plans** — DB plans, limits middleware, owner plan page, Super Admin plan editor.
4. **E-commerce** — storefront, cart, checkout, orders, eSewa, Khalti, COD.
5. **Dynamic website** — landing page, banners, menus, pages and pricing from DB, Super Admin editors.

Seed data: Free + Pro plans, one Super Admin, one demo business in BOTH mode with sample products.
