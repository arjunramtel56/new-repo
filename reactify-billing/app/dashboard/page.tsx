import Link from "next/link";
import { requireBusiness } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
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

export default async function DashboardPage() {
  const { organization, role } = await requireBusiness();
  const businessId = organization.id;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [
    invoiceCount,
    monthInvoices,
    issuedInvoices,
    productCount,
    lowStock,
    orderCount,
    recentInvoices,
  ] = await Promise.all([
    prisma.invoice.count({ where: { businessId } }),
    prisma.invoice.aggregate({
      where: {
        businessId,
        issuedAt: { gte: monthStart },
        status: { notIn: ["DRAFT", "CANCELLED"] },
      },
      _sum: { totalPaisa: true },
      _count: true,
    }),
    prisma.invoice.findMany({
      where: { businessId, status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID"] } },
      select: { totalPaisa: true, paidPaisa: true },
    }),
    prisma.product.count({ where: { businessId, isActive: true } }),
    // Each product has its own low-stock level, so compare in code.
    prisma.product
      .findMany({
        where: { businessId, trackStock: true },
        select: { stockQty: true, lowStockAt: true },
      })
      .then(
        (rows) =>
          rows.filter(
            (row) => Number(row.stockQty) <= Number(row.lowStockAt ?? 5),
          ).length,
      ),
    prisma.order.count({ where: { businessId } }),
    prisma.invoice.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { customer: true },
    }),
  ]);

  const outstanding = issuedInvoices.reduce(
    (sum, invoice) => sum + Math.max(0, invoice.totalPaisa - invoice.paidPaisa),
    0,
  );

  const billing = organization.businessType !== "ECOMMERCE";
  const ecommerce = organization.businessType !== "BILLING";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Namaste, {organization.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Today is {formatDate(new Date())} in Kathmandu.
          </p>
        </div>
        {billing ? (
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
            <Link href="/dashboard/invoices/new">New invoice</Link>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              This month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {formatPaisa(monthInvoices._sum.totalPaisa ?? 0)}
            </p>
            <p className="text-xs text-muted-foreground">
              {monthInvoices._count} invoice(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              To collect
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{formatPaisa(outstanding)}</p>
            <p className="text-xs text-muted-foreground">Unpaid balance</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{productCount}</p>
            <p className="text-xs text-muted-foreground">
              {lowStock > 0 ? `${lowStock} low on stock` : "Stock is fine"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {ecommerce ? "Online orders" : "All invoices"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {ecommerce ? orderCount : invoiceCount}
            </p>
            <p className="text-xs text-muted-foreground">
              {ecommerce ? "Storefront orders" : "All time"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent invoices</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/invoices">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentInvoices.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No invoices yet. Create your first one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/invoices/${invoice.id}`}
                        className="font-medium hover:underline"
                      >
                        {invoice.number}
                      </Link>
                    </TableCell>
                    <TableCell>{invoice.customer?.name ?? "Walk-in"}</TableCell>
                    <TableCell>{formatDate(invoice.issuedAt ?? invoice.createdAt)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          invoice.status === "CANCELLED" ? "destructive" : "secondary"
                        }
                      >
                        {invoice.status.replaceAll("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatPaisa(invoice.totalPaisa)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {role === "owner" ? (
        <p className="text-xs text-muted-foreground">
          You are the owner. Only owners can change the plan and business settings.
        </p>
      ) : null}
    </div>
  );
}
