import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy — Reactify Billing System",
  description: "What data Reactify Billing System collects and how it is used.",
};

const SECTIONS = [
  {
    title: "What we collect",
    items: [
      "Account details: your name, email and password hash.",
      "Business details: business name, PAN, VAT status, address, phone and logo.",
      "Shop data: products, stock, customers, invoices, orders and payments you enter.",
      "Payment keys for eSewa, Khalti and Fonepay, if you turn them on.",
      "Basic logs: sign-in time, IP address and actions in the audit log.",
    ],
  },
  {
    title: "Why we use it",
    items: [
      "To run your workspace: bills, stock, orders and reports.",
      "To keep your account safe and to stop abuse.",
      "To send service messages, such as an invite or an order alert.",
      "To answer your support requests.",
    ],
  },
  {
    title: "Who can see it",
    items: [
      "You and the staff you invite to your business.",
      "Our support team, only when needed to fix a problem you report.",
      "Nobody else. We do not sell your data.",
      "Payment gateways see only what they need to take a payment.",
    ],
  },
  {
    title: "Where it is kept",
    items: [
      "On servers you can control: use the Docker setup to host in Nepal.",
      "Database backups are made daily and should be restored and tested.",
      "Store secrets and merchant keys in environment files, never in code.",
    ],
  },
  {
    title: "How long we keep it",
    items: [
      "Invoices and credit notes are kept while your account is open, because tax records are needed.",
      "Other data is deleted or handed to you when you close your account, unless the law says we must keep it.",
    ],
  },
  {
    title: "Your choices",
    items: [
      "Export your sales, purchases and VAT registers to Excel at any time.",
      "Ask for a copy of your data or for a correction.",
      "Ask us to delete data that we do not have to keep.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <div className="space-y-3 border-b pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Privacy policy
        </h1>
        <p className="text-sm text-slate-500">Last updated: 12 December 2026</p>
        <p className="text-slate-600">
          This policy explains what Reactify Billing System does with your data.
          We keep it short and plain.
        </p>
      </div>

      <div className="mt-8 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">{section.title}</h2>
            <ul className="space-y-1.5 text-sm leading-relaxed text-slate-600">
              {section.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-emerald-600">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-10 rounded-xl border bg-slate-50 p-4 text-sm text-slate-600">
        To use your rights, write to{" "}
        <a href="mailto:hello@reactify.np" className="text-emerald-700 underline">
          hello@reactify.np
        </a>
        . See also the{" "}
        <Link href="/terms" className="text-emerald-700 underline">
          terms of service
        </Link>
        .
      </div>
    </div>
  );
}
