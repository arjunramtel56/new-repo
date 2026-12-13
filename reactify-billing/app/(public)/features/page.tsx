import Link from "next/link";
import type { Metadata } from "next";
import {
  Barcode,
  BookOpen,
  Boxes,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Languages,
  LayoutDashboard,
  LockKeyhole,
  Package,
  Printer,
  ReceiptText,
  RotateCcw,
  Server,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  TicketPercent,
  Truck,
  Users,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Features — Reactify Billing System",
  description:
    "Billing, POS, VAT reports, stock, e-commerce, payments and plans for Nepali businesses.",
};

const GROUPS = [
  {
    title: "Billing and POS",
    blurb: "Fast counter sales with correct Nepali tax papers.",
    items: [
      { icon: ReceiptText, title: "VAT invoices", text: "PAN, 13% VAT only when registered, discounts and amount in words." },
      { icon: FileText, title: "Fiscal-year numbering", text: "Numbers follow the Nepali fiscal year and never repeat." },
      { icon: Printer, title: "A4, A5 and till roll", text: "Print on A4 or A5 paper with any printer, or on a 58/80 mm till roll. 'Copy of Original' on reprints." },
      { icon: Barcode, title: "Code 128 barcode", text: "Scan a SKU at the counter or print barcodes for shelves." },
      { icon: CreditCard, title: "Split payment", text: "Take part cash and part online in one sale." },
      { icon: WifiOff, title: "Offline queue", text: "Keep billing when the internet drops. Sales sync later." },
    ],
  },
  {
    title: "Stock and accounts",
    blurb: "One stock, one ledger, no surprises.",
    items: [
      { icon: Boxes, title: "Stock movements", text: "Every sale, return and adjustment writes a ledger row." },
      { icon: Package, title: "Variants and categories", text: "Sizes, colours and groups for your products." },
      { icon: Users, title: "Customer udharo", text: "Credit sales and payments in one running balance." },
      { icon: BookOpen, title: "Suppliers and purchases", text: "Buy stock, record supplier bills and keep purchase VAT for your auditor." },
      { icon: FileSpreadsheet, title: "Excel and PDF export", text: "Sales, purchase and VAT registers for your auditor." },
      { icon: ShieldCheck, title: "Credit notes", text: "Returns with stock put back and a linked credit note." },
    ],
  },
  {
    title: "Online store",
    blurb: "A shop that shares the same stock as your counter.",
    items: [
      { icon: ShoppingBag, title: "Your own storefront", text: "Subdomain at once, your own domain on Pro." },
      { icon: Truck, title: "Delivery charge", text: "Zones, charges and free delivery above a set amount." },
      { icon: TicketPercent, title: "Order status page", text: "Customers see their order and payment status from a private link." },
      { icon: Smartphone, title: "eSewa, Khalti, Fonepay", text: "Online payment plus cash on delivery." },
      { icon: LayoutDashboard, title: "Editable website", text: "Hero text, colours, pages, menus and banners from the admin." },
      { icon: Languages, title: "Nepali dates", text: "Every bill shows Bikram Sambat and AD dates, with amounts in NPR." },
      { icon: TicketPercent, title: "Coupons", text: "Percent or fixed discounts with a minimum order and a use limit." },
      { icon: RotateCcw, title: "Reviews and returns", text: "Approve reviews, log a return and put goods back in stock." },
    ],
  },
  {
    title: "Team, plans and safety",
    blurb: "Grow from one shop to many branches.",
    items: [
      { icon: Users, title: "Roles", text: "Super admin, owner, staff and customer, each with limits." },
      { icon: LockKeyhole, title: "Roles checked on the server", text: "Every query is filtered by your business." },
      { icon: ShieldCheck, title: "Audit log", text: "See who changed what, and when." },
      { icon: Server, title: "Self-host in Nepal", text: "Docker image, daily backup and a tested restore." },
      { icon: CreditCard, title: "Plans with limits", text: "Invoice, product and staff limits enforced on the server." },
      { icon: FileText, title: "Legal details", text: "PAN, address and contact in the shop footer." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Features
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
          Everything a Nepali shop needs
        </h1>
        <p className="text-slate-600">
          Billing, stock, online orders and reports in one workspace. Turn on
          only the parts you need.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
            <Link href="/register">Start free</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/pricing">See plans</Link>
          </Button>
        </div>
      </div>

      <section className="mt-16 rounded-xl border border-dashed bg-slate-50 p-6">
        <h2 className="text-lg font-semibold text-slate-900">Next on the list</h2>
        <p className="mt-1 text-sm text-slate-600">
          These parts are planned or in progress. They are not sold as ready yet.
        </p>
        <ul className="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
          {[
            "Two-step login for owners and admins",
            "Rate limits on login and actions",
            "Nepali and English switch",
            "Category and variant screens",
            "Credit note lines for a part return",
          ].map((item) => (
            <li key={item} className="flex gap-2">
              <span className="text-emerald-600">•</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 space-y-16">
        {GROUPS.map((group) => (
          <section key={group.title} className="space-y-6">
            <div className="space-y-1 border-b pb-4">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                {group.title}
              </h2>
              <p className="text-sm text-slate-600">{group.blurb}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-xl border p-5">
                    <Icon className="mb-3 size-5 text-emerald-700" />
                    <h3 className="font-medium text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
