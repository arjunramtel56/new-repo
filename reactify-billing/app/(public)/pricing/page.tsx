import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Minus } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing — Reactify Billing System",
  description:
    "Free, Pro and Business plans in NPR. Billing, online store, own domain and SMS.",
};

function limitText(value: number) {
  return value < 0 ? "Unlimited" : String(value);
}

function yesNo(value: boolean) {
  return value ? (
    <CheckCircle2 className="ml-auto size-4 text-emerald-600" />
  ) : (
    <Minus className="ml-auto size-4 text-slate-300" />
  );
}

export default async function PricingPage() {
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const rows = [
    { label: "Staff", value: (plan: (typeof plans)[number]) => limitText(plan.maxStaff) },
    { label: "Products", value: (plan: (typeof plans)[number]) => limitText(plan.maxProducts) },
    { label: "Customers", value: (plan: (typeof plans)[number]) => limitText(plan.maxCustomers) },
    {
      label: "Invoices / month",
      value: (plan: (typeof plans)[number]) => limitText(plan.maxInvoicesPerMonth),
    },
    { label: "Branches", value: (plan: (typeof plans)[number]) => limitText(plan.maxBranches) },
    { label: "Billing and POS", value: (plan: (typeof plans)[number]) => yesNo(plan.allowBilling) },
    { label: "Online store", value: (plan: (typeof plans)[number]) => yesNo(plan.allowEcommerce) },
    {
      label: "Own domain",
      value: (plan: (typeof plans)[number]) => yesNo(plan.allowCustomDomain),
    },
    { label: "SMS alerts", value: (plan: (typeof plans)[number]) => yesNo(plan.allowSms) },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
          Pricing
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
          Pay for what you grow into
        </h1>
        <p className="text-slate-600">
          Prices in NPR, per month, VAT not included. Start free. No card needed.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-900">{plan.name}</CardTitle>
                {plan.pricePaisa === 0 ? <Badge variant="secondary">Free</Badge> : null}
              </div>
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
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {limitText(plan.maxInvoicesPerMonth)} invoices / month
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {limitText(plan.maxProducts)} products
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  {limitText(plan.maxStaff)} staff
                </li>
                {plan.featureList.map((feature) => (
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
                <Link href="/register">
                  Start with {plan.name}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-14 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Plan limits</th>
              {plans.map((plan) => (
                <th key={plan.id} className="px-4 py-3 font-medium">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-4 py-3 text-slate-600">{row.label}</td>
                {plans.map((plan) => (
                  <td key={plan.id} className="px-4 py-3 text-slate-900">
                    <span className="flex items-center">{row.value(plan)}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Limits are checked on the server. VAT is added to plan prices as per
        Nepali law. Need a branch setup or migration help?{" "}
        <Link href="/contact" className="text-emerald-700 underline">
          Talk to us
        </Link>
        .
      </p>

      <div className="mt-14 rounded-2xl bg-emerald-950 px-6 py-12 text-center text-emerald-50">
        <h2 className="text-2xl font-semibold tracking-tight">
          Try it before you pay
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-emerald-100/80">
          The free plan has no end date. Move up only when you need more
          invoices, staff or your own domain.
        </p>
        <Button asChild size="lg" className="mt-6 bg-white text-emerald-900 hover:bg-emerald-50">
          <Link href="/register">Create free account</Link>
        </Button>
      </div>
    </div>
  );
}
