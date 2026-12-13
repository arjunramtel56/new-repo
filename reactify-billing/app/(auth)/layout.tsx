import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Quote } from "lucide-react";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Reactify Billing System workspace.",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-emerald-950 p-10 text-emerald-50 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.25),transparent_55%)]"
        />
        <Link href="/" className="relative flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-emerald-900">
            R
          </span>
          <span className="text-lg font-semibold tracking-tight">Reactify</span>
        </Link>

        <div className="relative space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-semibold leading-tight">
              Billing and online sales, in one place.
            </h2>
            <p className="max-w-sm text-emerald-100/80">
              Invoices with PAN and 13% VAT, stock, customers and a storefront
              for every Nepali business.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-emerald-100/90">
            {[
              "NPR amounts, Asia/Kathmandu time and BS dates",
              "eSewa, Khalti, Fonepay and cash on delivery",
              "Each business sees only its own data",
              "Issued invoices are locked for your safety",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                {item}
              </li>
            ))}
          </ul>

          <figure className="max-w-sm rounded-xl border border-emerald-800/70 bg-emerald-900/40 p-4">
            <Quote className="size-4 text-emerald-400" />
            <blockquote className="mt-2 text-sm text-emerald-50/90">
              We print 80 mm receipts at the counter and take orders online.
              Stock is correct in both places.
            </blockquote>
            <figcaption className="mt-2 text-xs text-emerald-200/70">
              Sunrise Traders, Kathmandu
            </figcaption>
          </figure>
        </div>

        <div className="relative flex items-center justify-between text-xs text-emerald-100/60">
          <p>© {new Date().getFullYear()} Reactify Billing System</p>
          <div className="flex gap-4">
            <Link href="/terms" className="hover:text-emerald-50">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-emerald-50">
              Privacy
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col bg-white">
        <div className="flex items-center justify-between p-5 lg:justify-end">
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white">
              R
            </span>
            <span className="font-semibold tracking-tight">Reactify</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
          >
            Back to site <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <p className="px-5 pb-6 text-center text-xs text-slate-500 lg:hidden">
          © {new Date().getFullYear()} Reactify Billing System · Kathmandu, Nepal
        </p>
      </div>
    </div>
  );
}
