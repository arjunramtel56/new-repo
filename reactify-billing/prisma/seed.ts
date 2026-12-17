import "dotenv/config";
import { prisma } from "../lib/db";
import { auth } from "../lib/auth";

// Run in production with: ADMIN_EMAIL and ADMIN_PASSWORD set.
// Demo users and demo shop data only go in when NODE_ENV is not production
// or when SEED_DEMO=true is set on purpose.
const isProd = process.env.NODE_ENV === "production";
const withDemo = !isProd || process.env.SEED_DEMO === "true";
const adminEmail = (process.env.ADMIN_EMAIL || "admin@reactify.np").toLowerCase();
const adminPassword =
  process.env.ADMIN_PASSWORD || (isProd ? "" : "Admin@12345");

async function ensureUser(name: string, email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const result = await auth.api.signUpEmail({
    body: { name, email, password },
  });
  return result.user;
}

async function seedPlans() {
  // Limit of -1 means unlimited.
  const plans = [
    {
      slug: "free",
      name: "Free",
      description: "For a small shop that is starting out.",
      pricePaisa: 0,
      interval: "MONTH" as const,
      featureList: [
        "100 invoices / month",
        "50 products",
        "Subdomain storefront",
        "COD and static QR",
      ],
      maxStaff: 1,
      maxProducts: 50,
      maxCustomers: 200,
      maxInvoicesPerMonth: 100,
      maxBranches: 1,
      allowBilling: true,
      allowEcommerce: true,
      allowCustomDomain: false,
      allowSms: false,
      sortOrder: 1,
    },
    {
      slug: "pro",
      name: "Pro",
      description: "Unlimited billing, online store and own domain.",
      pricePaisa: 149900,
      interval: "MONTH" as const,
      featureList: [
        "Unlimited invoices and products",
        "Custom domain",
        "5 staff",
        "eSewa, Khalti and Fonepay",
        "VAT and BS/AD reports",
      ],
      maxStaff: 5,
      maxProducts: -1,
      maxCustomers: -1,
      maxInvoicesPerMonth: -1,
      maxBranches: 1,
      allowBilling: true,
      allowEcommerce: true,
      allowCustomDomain: true,
      allowSms: false,
      sortOrder: 2,
    },
    {
      slug: "business",
      name: "Business",
      description: "For teams with many branches and orders.",
      pricePaisa: 349900,
      interval: "MONTH" as const,
      featureList: [
        "Unlimited staff and invoices",
        "Multi-branch stock sync",
        "SMS due and order alerts",
        "Priority support",
      ],
      maxStaff: -1,
      maxProducts: -1,
      maxCustomers: -1,
      maxInvoicesPerMonth: -1,
      maxBranches: -1,
      allowBilling: true,
      allowEcommerce: true,
      allowCustomDomain: true,
      allowSms: true,
      sortOrder: 3,
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
  }
}

async function seedAdmin() {
  if (!adminPassword || adminPassword.length < 8) {
    throw new Error(
      "Set ADMIN_PASSWORD (at least 8 characters) before seeding in production.",
    );
  }
  const admin = await ensureUser("Super Admin", adminEmail, adminPassword);
  await prisma.user.update({
    where: { id: admin.id },
    data: { role: "super_admin", emailVerified: true },
  });
  console.log(`Super Admin: ${adminEmail}`);
}

async function seedDemo() {
  const proPlan = await prisma.plan.findUniqueOrThrow({ where: { slug: "pro" } });
  const admin = await ensureUser("Super Admin", adminEmail, adminPassword);
  const owner = await ensureUser("Sunrise Owner", "owner@demo.np", "Owner@12345");
  await prisma.user.update({
    where: { id: owner.id },
    data: { emailVerified: true },
  });

  const existingOrg = await prisma.organization.findUnique({
    where: { slug: "sunrise-traders" },
  });

  const organization =
    existingOrg ??
    (await prisma.organization.create({
      data: {
        id: crypto.randomUUID(),
        name: "Sunrise Traders",
        slug: "sunrise-traders",
        businessType: "BOTH",
        panNumber: "123456789",
        vatRegistered: true,
        phone: "+977 9800000001",
        address: "New Baneshwor, Kathmandu",
        planId: proPlan.id,
        planStartedAt: new Date(),
        members: {
          create: [
            { id: crypto.randomUUID(), userId: owner.id, role: "owner" },
            { id: crypto.randomUUID(), userId: admin.id, role: "staff" },
          ],
        },
        storefront: {
          create: {
            id: crypto.randomUUID(),
            tagline: "Daily goods at fair prices",
            about: "Sunrise Traders sells groceries and household items in Kathmandu.",
            codEnabled: true,
            esewaEnabled: false,
            khaltiEnabled: false,
            isPublished: true,
          },
        },
      },
    }));

  await prisma.subscription.upsert({
    where: { id: `sub-${organization.id}` },
    update: {},
    create: {
      id: `sub-${organization.id}`,
      businessId: organization.id,
      planId: proPlan.id,
      status: "ACTIVE",
      amountPaisa: proPlan.pricePaisa,
      interval: proPlan.interval,
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.storeConfig.upsert({
    where: { businessId: organization.id },
    update: {},
    create: {
      businessId: organization.id,
      theme: { primary: "#047857", radius: "0.5rem", font: "sans" },
      seo: {
        title: "Sunrise Traders",
        description: "Daily goods at fair prices in Kathmandu.",
      },
      sections: [
        { type: "hero", title: "Daily goods at fair prices", ctaLabel: "Shop now" },
        { type: "featured", title: "Popular items" },
      ],
    },
  });

  const products = [
    { sku: "RICE-5KG", name: "Rice 5 kg", pricePaisa: 95000, stockQty: 30 },
    { sku: "OIL-1L", name: "Sunflower Oil 1 L", pricePaisa: 32000, stockQty: 12 },
    { sku: "TEA-250G", name: "Ilam Tea 250 g", pricePaisa: 18000, stockQty: 3 },
    { sku: "SOAP", name: "Bath Soap", pricePaisa: 7500, stockQty: 100 },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { businessId_sku: { businessId: organization.id, sku: product.sku } },
      update: {},
      create: {
        businessId: organization.id,
        sku: product.sku,
        name: product.name,
        pricePaisa: product.pricePaisa,
        stockQty: product.stockQty,
        lowStockAt: 5,
        description: `${product.name} from Sunrise Traders.`,
      },
    });
  }

  if ((await prisma.customer.count({ where: { businessId: organization.id } })) === 0) {
    await prisma.customer.createMany({
      data: [
        {
          id: crypto.randomUUID(),
          businessId: organization.id,
          name: "Sita Sharma",
          phone: "9801111111",
          email: "sita@example.com",
          panNumber: "987654321",
          address: "Lalitpur",
        },
        {
          id: crypto.randomUUID(),
          businessId: organization.id,
          name: "Ram Thapa",
          phone: "9802222222",
          address: "Bhaktapur",
        },
      ],
    });
  }

  // Active organisation for the demo owner.
  await prisma.session.updateMany({
    where: { userId: owner.id },
    data: { activeOrganizationId: organization.id },
  });

  console.log("Demo data done. Owner: owner@demo.np / Owner@12345");
}

async function seedSiteDefaults() {
  if (!(await prisma.siteSetting.findUnique({ where: { key: "hero" } }))) {
    await prisma.siteSetting.createMany({
      data: [
        {
          key: "hero",
          value: {
            title: "Billing and online sales for your business.",
            subtitle:
              "Create VAT invoices, track stock and sell online. Each business gets its own workspace and storefront.",
            ctaLabel: "Create free account",
            ctaUrl: "/register",
          },
        },
        {
          key: "features",
          value: [
            {
              title: "VAT invoices",
              text: "13% VAT, PAN and discounts. Issued invoices are locked.",
            },
            {
              title: "Shared stock",
              text: "Billing and the shop use the same products and stock.",
            },
            {
              title: "Online payments",
              text: "eSewa, Khalti and cash on delivery.",
            },
            {
              title: "Plans with limits",
              text: "Free and paid plans checked on the server.",
            },
          ],
        },
      ],
    });
  }

  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: "VAT invoices in seconds",
          subtitle: "PAN, 13% VAT, discounts and credit notes. All in NPR.",
          ctaLabel: "Start free",
          ctaUrl: "/register",
          sortOrder: 1,
        },
        {
          title: "Sell online with eSewa and Khalti",
          subtitle: "Publish your storefront and take orders today.",
          ctaLabel: "See plans",
          ctaUrl: "/pricing",
          sortOrder: 2,
        },
      ],
    });
  }

  if (!(await prisma.menu.findUnique({ where: { key: "header" } }))) {
    await prisma.menu.create({
      data: {
        key: "header",
        label: "Header",
        items: {
          create: [
            { label: "Features", url: "/features", sortOrder: 1 },
            { label: "Pricing", url: "/pricing", sortOrder: 2 },
            { label: "About", url: "/about", sortOrder: 3 },
            { label: "Contact", url: "/contact", sortOrder: 4 },
          ],
        },
      },
    });
  }

  if (!(await prisma.menu.findUnique({ where: { key: "footer" } }))) {
    await prisma.menu.create({
      data: {
        key: "footer",
        label: "Footer",
        items: {
          create: [
            { label: "Pricing", url: "/pricing", sortOrder: 1 },
            { label: "About", url: "/about", sortOrder: 2 },
            { label: "Terms", url: "/terms", sortOrder: 3 },
            { label: "Privacy", url: "/privacy", sortOrder: 4 },
          ],
        },
      },
    });
  }

  if (!(await prisma.page.findUnique({ where: { slug: "about" } }))) {
    await prisma.page.create({
      data: {
        slug: "about",
        title: "About Reactify",
        body: "Reactify Billing System helps Nepali businesses bill customers and sell online from one place.",
        isPublished: true,
      },
    });
  }
}

async function main() {
  await seedPlans();
  await seedAdmin();
  await seedSiteDefaults();
  if (withDemo) await seedDemo();
  console.log("Seed done.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    process.exit(0);
  });
