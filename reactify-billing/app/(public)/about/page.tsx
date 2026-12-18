import Link from "next/link";
import type { Metadata } from "next";
import { HeartHandshake, Landmark, MapPin, ReceiptText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About — Digital Billing System",
  description:
    "Digital Billing System helps Nepali businesses bill customers and sell online from one place.",
};

const VALUES = [
  {
    icon: ReceiptText,
    title: "Nepal first",
    text: "NPR amounts, 13% VAT, PAN on every invoice, Bikram Sambat dates and fiscal-year numbers.",
  },
  {
    icon: ShieldCheck,
    title: "Honest records",
    text: "Issued invoices stay as issued. Corrections go through credit notes, as the law expects.",
  },
  {
    icon: Landmark,
    title: "Local hosting",
    text: "Self-host with Docker in Nepal and keep a daily backup you can restore.",
  },
  {
    icon: HeartHandshake,
    title: "Small shops too",
    text: "The free plan is real. A single shop can bill, stock and sell online with no card.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-3xl space-y-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <MapPin className="size-3.5" /> Kathmandu, Nepal
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
          Software built around Nepali shop work
        </h1>
        <p className="text-lg text-slate-600">
          Most billing tools are made for another country. Digital Billing
          System starts from the counter: a queue, a thermal printer and a tax
          office that wants clear records.
        </p>
      </div>

      <div className="mt-14 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border bg-slate-50 p-8">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Why we made it
          </h2>
          <p className="text-slate-600">
            Shops often keep bills in one program and their online orders in
            another. Stock goes wrong, and the VAT report has to be rebuilt by
            hand. Digital Billing System puts the counter and the online shop on
            one set of products, stock and invoices.
          </p>
          <p className="text-slate-600">
            It also has to work on a slow connection. The POS keeps billing when
            the internet drops and sends the sales when it returns.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border bg-emerald-950 p-8 text-emerald-50">
          <h2 className="text-2xl font-semibold tracking-tight">What we hold to</h2>
          <ul className="space-y-3 text-sm text-emerald-100/90">
            <li>• Your data is yours. You can export and you can self-host.</li>
            <li>• A bill, once issued, is never changed quietly.</li>
            <li>• Prices and limits are shown before you pay.</li>
            <li>• Support in Nepali and English, from Kathmandu.</li>
          </ul>
        </div>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VALUES.map((value) => {
          const Icon = value.icon;
          return (
            <div key={value.title} className="rounded-xl border p-5">
              <Icon className="mb-3 size-5 text-emerald-700" />
              <h3 className="font-medium text-slate-900">{value.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{value.text}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-16 rounded-2xl border bg-slate-50 px-6 py-12 text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Start with your own shop
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-slate-600">
          Make a free account, add a few products and print your first invoice
          today.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
            <Link href="/register">Create free account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contact">Talk to us</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
