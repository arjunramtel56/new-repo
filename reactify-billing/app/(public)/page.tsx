import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Barcode,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Package,
  Printer,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  WifiOff,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Billing System — Billing, VAT and online store for Nepal",
  description:
    "Make VAT invoices, track stock and sell online. One workspace and one storefront for every Nepali business. Start free.",
};

type Hero = { title?: string; subtitle?: string; ctaLabel?: string; ctaUrl?: string };
type Feature = { title: string; text: string };

const FEATURES = [
  {
    icon: ReceiptText,
    title: "VAT invoices",
    text: "PAN, 13% VAT, discounts and amount in words. Fiscal-year numbering that never repeats.",
  },
  {
    icon: Printer,
    title: "A5 and till roll print",
    text: "Print on A5 paper with any printer, or on a 58/80 mm roll. Code 128 barcode and Bikram Sambat dates.",
  },
  {
    icon: Package,
    title: "Shared stock",
    text: "Counter sales and online orders use the same products and stock. No double selling.",
  },
  {
    icon: ShoppingBag,
    title: "Your own storefront",
    text: "Categories, variants, photos, search, coupons and delivery charges, on your subdomain or domain.",
  },
  {
    icon: CreditCard,
    title: "Nepali payments",
    text: "eSewa, Khalti, Fonepay and cash on delivery. Delivery charge added to every order.",
  },
  {
    icon: FileText,
    title: "Reports and VAT register",
    text: "Sales, purchases, udharo and VAT registers. Export to Excel or PDF for your auditor.",
  },
  {
    icon: ShieldCheck,
    title: "Safe by default",
    text: "Each business sees only its own data. Issued invoices cannot be edited or deleted.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    text: "The POS keeps billing when the internet drops and syncs the queue when it is back.",
  },
];

const STEPS = [
  {
    title: "Create your account",
    text: "Add your business name, PAN and VAT status. Your free workspace is ready at once.",
  },
  {
    title: "Add products and customers",
    text: "Import your items, prices and stock. Set the delivery charge for your shop.",
  },
  {
    title: "Bill and sell",
    text: "Make invoices at the counter and take orders online. Stock and reports stay in step.",
  },
];

const FAQ = [
  {
    q: "Do I need to be VAT registered?",
    a: "No. Put 13% VAT only if you are registered. Without VAT, invoices show your PAN and no VAT line.",
  },
  {
    q: "Can I change my plan later?",
    a: "Yes. Start on Free and move to Pro or Business when you need more invoices, staff or your own domain.",
  },
  {
    q: "Where is my data kept?",
    a: "Your data stays in your workspace and is filtered by business on the server. You can self-host with Docker in Nepal.",
  },
  {
    q: "Can I use it on a phone?",
    a: "Yes. The dashboard, POS and storefront work on phones and tablets. You can also print from a thermal printer.",
  },
  {
    q: "How do I get paid online?",
    a: "Turn on eSewa, Khalti or Fonepay in your store settings and add your merchant keys. Cash on delivery works at once.",
  },
];

export default async function HomePage() {
  // Keep the landing page open when the database is down or empty.
  const data = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "hero" } }),
    prisma.siteSetting.findUnique({ where: { key: "features" } }),
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
    }),
  ]).catch(() => null);

  const heroSetting = data?.[0] ?? null;
  const featureSetting = data?.[1] ?? null;
  const banners = data?.[2] ?? [];
  const plans = data?.[3] ?? [];

  const hero = (heroSetting?.value ?? {}) as Hero;
  const customFeatures = (featureSetting?.value ?? []) as Feature[];

  const features = customFeatures.length
    ? customFeatures.map((feature, index) => ({
        icon: FEATURES[index % FEATURES.length].icon,
        title: feature.title,
        text: feature.text,
      }))
    : FEATURES;

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-emerald-50/70 via-white to-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <Badge className="border border-emerald-200 bg-emerald-100 text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              Made for Nepal · NPR · Bikram Sambat
            </Badge>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              {hero.title ?? "Billing and online sales for your business."}
            </h1>
            <p className="max-w-xl text-lg text-slate-600">
              {hero.subtitle ??
                "Make VAT invoices, track stock and sell online. Every business gets its own workspace and storefront."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="bg-emerald-700 hover:bg-emerald-800"
              >
                <Link href={hero.ctaUrl ?? "/register"}>
                  {hero.ctaLabel ?? "Create free account"}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/pricing">See plans</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              {[
                "Free plan, no card",
                "13% VAT ready",
                "Own storefront",
                "Works offline",
              ].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Product mock */}
          <div className="relative">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-emerald-900/5">
              <div className="flex items-center gap-1.5 border-b px-2 pb-2">
                <span className="size-2 rounded-full bg-rose-300" />
                <span className="size-2 rounded-full bg-amber-300" />
                <span className="size-2 rounded-full bg-emerald-300" />
                <span className="ml-2 text-xs text-slate-400">
                  yourbusiness.np/dashboard/pos
                </span>
              </div>

              <div className="space-y-3 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">
                    Sunrise Traders
                  </p>
                  <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
                    POS open
                  </Badge>
                </div>

                {[
                  { name: "Rice 5 kg", qty: 2, price: 95000 },
                  { name: "Ilam Tea 250 g", qty: 1, price: 18000 },
                ].map((line) => (
                  <div
                    key={line.name}
                    className="flex items-center justify-between rounded-lg border bg-slate-50/70 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{line.name}</p>
                      <p className="text-xs text-slate-500">
                        {line.qty} × {formatPaisa(line.price)}
                      </p>
                    </div>
                    <p className="font-medium text-slate-900">
                      {formatPaisa(line.price * line.qty)}
                    </p>
                  </div>
                ))}

                <div className="space-y-1 rounded-lg bg-emerald-950 p-3 text-sm text-emerald-50">
                  <div className="flex justify-between text-emerald-100/80">
                    <span>Subtotal</span>
                    <span>{formatPaisa(208000)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-100/80">
                    <span>VAT 13%</span>
                    <span>{formatPaisa(27040)}</span>
                  </div>
                  <div className="flex justify-between border-t border-emerald-800 pt-1 text-base font-semibold">
                    <span>Total</span>
                    <span>{formatPaisa(235040)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs text-slate-600">
                  <div className="rounded-lg border px-2 py-2">
                    <Barcode className="mx-auto mb-1 size-4 text-slate-700" />
                    Barcode
                  </div>
                  <div className="rounded-lg border px-2 py-2">
                    <Printer className="mx-auto mb-1 size-4 text-slate-700" />
                    80 mm print
                  </div>
                  <div className="rounded-lg border px-2 py-2">
                    <Smartphone className="mx-auto mb-1 size-4 text-slate-700" />
                    eSewa
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-10 -left-8 z-10 hidden rounded-xl border bg-white p-3 shadow-lg sm:block">
              <p className="text-xs text-slate-500">Today</p>
              <p className="text-lg font-semibold text-slate-900">
                {formatPaisa(1482050)}
              </p>
              <p className="flex items-center gap-1 text-xs text-emerald-700">
                <TrendingUp className="size-3.5" /> 12 invoices issued
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-b bg-white">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-4 py-10 text-center sm:grid-cols-4">
          {[
            { value: "13%", label: "VAT handled for you" },
            { value: "A5 · Roll", label: "Paper and till roll" },
            { value: "4", label: "Payment methods" },
            { value: "1", label: "Workspace and store" },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <p className="text-2xl font-semibold text-slate-900">{stat.value}</p>
              <p className="text-sm text-slate-600">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Banners from the admin site settings */}
      {banners.length > 0 ? (
        <section className="mx-auto w-full max-w-6xl px-4 pt-16">
          <div className="grid gap-4 md:grid-cols-3">
            {banners.map((banner) => (
              <Card key={banner.id} className="border-slate-200 shadow-none">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-base text-slate-900">
                    {banner.title}
                  </CardTitle>
                  <p className="text-sm text-slate-600">{banner.subtitle}</p>
                </CardHeader>
                {banner.ctaLabel && banner.ctaUrl ? (
                  <CardContent>
                    <Link
                      href={banner.ctaUrl}
                      className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline"
                    >
                      {banner.ctaLabel}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Features */}
      <section id="features" className="mx-auto w-full max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
            Everything in one place
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
            Bill at the counter. Sell on the web.
          </h2>
          <p className="text-slate-600">
            One set of products, stock and invoices. No copy-paste between two
            systems.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
              >
                <span className="mb-4 flex size-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="size-5" />
                </span>
                <h3 className="font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{feature.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* POS + store showcase */}
      <section className="border-y bg-slate-50">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-20 lg:grid-cols-2">
          <div className="space-y-5 rounded-2xl border bg-white p-8">
            <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <ReceiptText className="size-5" />
            </span>
            <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
              Counter billing that is quick to learn
            </h3>
            <p className="text-slate-600">
              Scan a barcode, pick a customer, take part cash and part online.
              The receipt prints on a 58 mm or 80 mm roll, or on A5 paper with
              any office printer.
            </p>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                "Split payments: cash, Fonepay, eSewa, Khalti, bank",
                "Credit notes for returns, with stock put back",
                "Udharo ledger for each customer",
                "Copy of Original label on every reprint",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Button asChild variant="outline">
              <Link href="/login">Open the POS demo</Link>
            </Button>
          </div>

          <div className="space-y-5 rounded-2xl border bg-white p-8">
            <span className="flex size-10 items-center justify-center rounded-lg bg-slate-900 text-white">
              <ShoppingBag className="size-5" />
            </span>
            <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
              A storefront your customers can trust
            </h3>
            <p className="text-slate-600">
              Publish a shop with your own address, colours and pages. Orders
              arrive in the dashboard with stock already taken off.
            </p>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                "Search, categories and product photos",
                "Delivery zones and free delivery above a limit",
                "Coupons, reviews and returns",
                "Your PAN, address and contact in the shop footer",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Button asChild variant="outline">
              <Link href="/store/sunrise-traders">See the demo shop</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
            Live in an afternoon
          </h2>
          <p className="text-slate-600">Three steps from sign-up to your first invoice.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="relative rounded-xl border p-6">
              <span className="mb-4 flex size-8 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section className="border-y bg-slate-50">
        <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2">
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                Simple plans
              </h2>
              <p className="text-slate-600">Start free. Upgrade when you grow.</p>
            </div>
            <Button asChild variant="outline">
              <Link href="/pricing">Compare all plans</Link>
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className={
                  plan.slug === "pro"
                    ? "relative flex flex-col border-emerald-600 shadow-md"
                    : "flex flex-col"
                }
              >
                {plan.slug === "pro" ? (
                  <span className="absolute -top-3 left-5 rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-medium text-white">
                    Most chosen
                  </span>
                ) : null}
                <CardHeader className="space-y-1">
                  <CardTitle className="text-slate-900">{plan.name}</CardTitle>
                  <p className="text-3xl font-semibold text-slate-900">
                    {plan.pricePaisa === 0 ? "NPR 0" : formatPaisa(plan.pricePaisa)}
                    {plan.pricePaisa > 0 ? (
                      <span className="text-sm font-normal text-slate-500">
                        {" "}
                        / {plan.interval === "MONTH" ? "month" : "year"}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-sm text-slate-600">{plan.description}</p>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {plan.featureList.slice(0, 5).map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    className={
                      plan.slug === "pro"
                        ? "mt-auto bg-emerald-700 hover:bg-emerald-800"
                        : "mt-auto"
                    }
                    variant={plan.slug === "pro" ? "default" : "outline"}
                  >
                    <Link href="/register">Start with {plan.name}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto w-full max-w-3xl px-4 py-20">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-slate-900">
          Common questions
        </h2>
        <div className="mt-8 divide-y rounded-xl border">
          {FAQ.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-900">
                {item.q}
                <span className="text-slate-400 group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-20">
        <div className="rounded-2xl bg-emerald-950 px-6 py-14 text-center text-emerald-50">
          <Building2 className="mx-auto mb-4 size-8 text-emerald-300" />
          <h2 className="text-3xl font-semibold tracking-tight">
            Ready for your first invoice?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-emerald-100/80">
            Make a free account in a minute. No card, no setup fee.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-white text-emerald-900 hover:bg-emerald-50">
              <Link href="/register">
                Create free account
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-emerald-700 bg-transparent text-emerald-50 hover:bg-emerald-900"
            >
              <Link href="/contact">Talk to us</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
