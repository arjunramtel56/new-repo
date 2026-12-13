import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of service — Reactify Billing System",
  description: "The rules for using Reactify Billing System.",
};

const SECTIONS = [
  {
    title: "1. Your account",
    body: [
      "You must give true details when you create an account and keep your password safe.",
      "One account belongs to one business. Staff log in with an invite from the owner.",
      "You are responsible for what your staff do in your workspace.",
    ],
  },
  {
    title: "2. Plans and payment",
    body: [
      "Plan prices and limits are shown on the pricing page and inside the dashboard. Prices are in NPR and do not include VAT.",
      "The free plan has limits on invoices, products, customers and staff. Paid plans renew monthly or yearly.",
      "If a payment fails, the workspace moves back to the free plan limits. Your data stays.",
    ],
  },
  {
    title: "3. Bills and tax",
    body: [
      "You are responsible for the tax details you enter, such as PAN, VAT status and invoice content.",
      "The system locks issued invoices. Use a credit note to correct a sale.",
      "Reports help you file, but they are not tax advice. Check with your auditor.",
    ],
  },
  {
    title: "4. Online shop and payments",
    body: [
      "You must have a lawful right to sell the goods in your shop.",
      "Payment gateways such as eSewa, Khalti and Fonepay are third-party services with their own terms.",
      "We are not part of the sale between you and your customer.",
    ],
  },
  {
    title: "5. Fair use",
    body: [
      "Do not use the service to break the law, to send spam, or to attack the service.",
      "Do not try to read other businesses' data.",
      "We may stop an account that harms the service or other users.",
    ],
  },
  {
    title: "6. Availability and data",
    body: [
      "We work to keep the service online, but we do not promise that it never stops.",
      "Keep your own export or backup if the data matters to your business.",
      "You can ask for your data in a common format when you leave.",
    ],
  },
  {
    title: "7. Changes",
    body: [
      "We may change these terms. We put the new date on this page and tell owners about important changes.",
      "Questions about these terms go to hello@reactify.np.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <div className="space-y-3 border-b pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Terms of service
        </h1>
        <p className="text-sm text-slate-500">Last updated: 12 December 2026</p>
        <p className="text-slate-600">
          These terms apply to Reactify Billing System, operated in Kathmandu,
          Nepal. Read them before you create an account.
        </p>
      </div>

      <div className="mt-8 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="text-sm leading-relaxed text-slate-600">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>

      <div className="mt-10 rounded-xl border bg-slate-50 p-4 text-sm text-slate-600">
        Questions? Write to{" "}
        <a href="mailto:hello@reactify.np" className="text-emerald-700 underline">
          hello@reactify.np
        </a>{" "}
        or use the{" "}
        <Link href="/contact" className="text-emerald-700 underline">
          contact page
        </Link>
        . See also the{" "}
        <Link href="/privacy" className="text-emerald-700 underline">
          privacy policy
        </Link>
        .
      </div>
    </div>
  );
}
