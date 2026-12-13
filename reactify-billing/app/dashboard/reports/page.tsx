import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { TIME_ZONE } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

function monthKey(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "short",
  }).format(date);
}

export default async function ReportsPage() {
  const { organization } = await requireBusiness();
  const businessId = organization.id;

  const [invoices, payments, topProducts] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        businessId,
        status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID", "CREDITED"] },
      },
      select: {
        issuedAt: true,
        totalPaisa: true,
        paidPaisa: true,
        vatPaisa: true,
        status: true,
      },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { businessId },
      select: { method: true, amountPaisa: true },
    }),
    prisma.invoiceItem.groupBy({
      by: ["description"],
      where: {
        invoice: {
          businessId,
          status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID", "CREDITED"] },
        },
      },
      _sum: { lineTotalPaisa: true, quantity: true },
      orderBy: { _sum: { lineTotalPaisa: "desc" } },
      take: 8,
    }),
  ]);

  const totals = invoices.reduce(
    (acc, invoice) => ({
      sales: acc.sales + invoice.totalPaisa,
      vat: acc.vat + invoice.vatPaisa,
      due: acc.due + Math.max(0, invoice.totalPaisa - invoice.paidPaisa),
    }),
    { sales: 0, vat: 0, due: 0 },
  );

  const byMonth = new Map<string, { sales: number; vat: number; count: number }>();
  for (const invoice of invoices) {
    if (!invoice.issuedAt) continue;
    const key = monthKey(invoice.issuedAt);
    const row = byMonth.get(key) ?? { sales: 0, vat: 0, count: 0 };
    row.sales += invoice.totalPaisa;
    row.vat += invoice.vatPaisa;
    row.count += 1;
    byMonth.set(key, row);
  }

  const byMethod = new Map<string, number>();
  for (const payment of payments) {
    byMethod.set(
      payment.method,
      (byMethod.get(payment.method) ?? 0) + payment.amountPaisa,
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Issued documents only. Times shown in Asia/Kathmandu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="/dashboard/reports/vat" download>
              Export VAT register (Excel)
            </a>
          </Button>
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
            <a href="/dashboard/reports/profit">Profit report</a>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatPaisa(totals.sales)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              VAT collected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatPaisa(totals.vat)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Still to collect
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatPaisa(totals.due)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sales by month</CardTitle>
        </CardHeader>
        <CardContent>
          {byMonth.size === 0 ? (
            <p className="text-sm text-muted-foreground">No issued invoices yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead className="text-right">Invoices</TableHead>
                  <TableHead className="text-right">Sales</TableHead>
                  <TableHead className="text-right">VAT</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...byMonth.entries()].map(([month, row]) => (
                  <TableRow key={month}>
                    <TableCell>{month}</TableCell>
                    <TableCell className="text-right">{row.count}</TableCell>
                    <TableCell className="text-right">{formatPaisa(row.sales)}</TableCell>
                    <TableCell className="text-right">{formatPaisa(row.vat)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payments by method</CardTitle>
          </CardHeader>
          <CardContent>
            {byMethod.size === 0 ? (
              <p className="text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {[...byMethod.entries()].map(([method, amount]) => (
                  <li key={method} className="flex justify-between border-b pb-2">
                    <span>{method}</span>
                    <span className="font-medium">{formatPaisa(amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top items</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items sold yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {topProducts.map((row) => (
                  <li key={row.description} className="flex justify-between border-b pb-2">
                    <span>
                      {row.description}
                      <span className="text-muted-foreground">
                        {" "}
                        · {Number(row._sum.quantity ?? 0)} sold
                      </span>
                    </span>
                    <span className="font-medium">
                      {formatPaisa(row._sum.lineTotalPaisa ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
