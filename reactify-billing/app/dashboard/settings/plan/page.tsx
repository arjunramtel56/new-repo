import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { assignPlan } from "@/actions/plan";
import { formatDate } from "@/lib/datetime";
import { formatPaisa } from "@/lib/money";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

function limitText(value: number) {
  return value < 0 ? "Unlimited" : String(value);
}

export default async function PlanSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization, role } = await requireBusiness();
  const { error } = await searchParams;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [plans, products, customers, staff, monthInvoices] = await Promise.all([
    prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.count({ where: { businessId: organization.id } }),
    prisma.customer.count({ where: { businessId: organization.id } }),
    prisma.member.count({
      where: { organizationId: organization.id, role: { in: ["owner", "staff"] } },
    }),
    prisma.invoice.count({
      where: { businessId: organization.id, createdAt: { gte: monthStart } },
    }),
  ]);

  const plan = organization.plan;
  const usage = [
    { label: "Staff", value: staff, limit: limitText(plan?.maxStaff ?? 1) },
    { label: "Products", value: products, limit: limitText(plan?.maxProducts ?? 20) },
    { label: "Customers", value: customers, limit: limitText(plan?.maxCustomers ?? 50) },
    { label: "Invoices this month", value: monthInvoices, limit: limitText(plan?.maxInvoicesPerMonth ?? 20) },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Plan</h1>
        <p className="text-sm text-muted-foreground">
          Limits are checked on the server when you create records.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Current plan</CardTitle>
          <Badge variant="secondary">{plan?.name ?? "No plan"}</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {usage.map((row) => (
              <div key={row.label} className="rounded-lg border p-3">
                <p className="text-sm text-muted-foreground">{row.label}</p>
                <p className="text-lg font-semibold">
                  {row.value}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    / {row.limit}
                  </span>
                </p>
              </div>
            ))}
          </div>
          {organization.planEndsAt ? (
            <p className="text-xs text-muted-foreground">
              Paid until {formatDate(organization.planEndsAt)}. Renew by choosing the
              plan again.
            </p>
          ) : null}
          {role !== "owner" ? (
            <p className="text-sm text-muted-foreground">
              Only the owner can change the plan.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((option) => (
          <Card key={option.id} className="flex flex-col">
            <CardHeader className="space-y-1">
              <CardTitle className="text-base">{option.name}</CardTitle>
              <p className="text-xl font-semibold">
                {option.pricePaisa === 0 ? "Free" : formatPaisa(option.pricePaisa)}
                <span className="text-xs font-normal text-muted-foreground">
                  {option.pricePaisa === 0
                    ? ""
                    : ` / ${option.interval === "MONTH" ? "month" : "year"}`}
                </span>
              </p>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-3 text-sm">
              <ul className="space-y-1 text-muted-foreground">
                <li>{limitText(option.maxStaff)} staff</li>
                <li>{limitText(option.maxProducts)} products</li>
                <li>{limitText(option.maxCustomers)} customers</li>
                <li>{limitText(option.maxInvoicesPerMonth)} invoices / month</li>
                <li>Billing: {option.allowBilling ? "yes" : "no"}</li>
                <li>Online store: {option.allowEcommerce ? "yes" : "no"}</li>
                <li>Own domain: {option.allowCustomDomain ? "yes" : "no"}</li>
                <li>SMS alerts: {option.allowSms ? "yes" : "no"}</li>
              </ul>
              {role === "owner" && option.id !== plan?.id ? (
                <form action={assignPlan}>
                  <input type="hidden" name="planId" value={option.id} />
                  <Button type="submit" className="w-full" variant="outline">
                    Choose {option.name}
                  </Button>
                </form>
              ) : (
                <Badge variant="outline" className="w-fit">
                  {option.id === plan?.id ? "Current plan" : "Owner only"}
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        You can move to a free plan yourself. A paid plan needs payment first: send a
        request to Reactify, and a Super Admin switches the plan.
      </p>
    </div>
  );
}
