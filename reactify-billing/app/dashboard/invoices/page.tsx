import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

const filters = [
  { key: "ALL", label: "All" },
  { key: "DRAFT", label: "Drafts" },
  { key: "ISSUED", label: "Issued" },
  { key: "PARTIALLY_PAID", label: "Part paid" },
  { key: "PAID", label: "Paid" },
  { key: "CREDITED", label: "Credited" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { status } = await searchParams;
  const active = filters.some((filter) => filter.key === status) ? status! : "ALL";

  const invoices = await prisma.invoice.findMany({
    where: {
      businessId: organization.id,
      ...(active === "ALL" ? {} : { status: active as never }),
    },
    orderBy: { createdAt: "desc" },
    include: { customer: true },
    take: 200,
  });

  // Cancelled bills stay in the list but do not count as sales or dues.
  const totals = invoices.reduce(
    (sum, invoice) =>
      invoice.status === "CANCELLED"
        ? sum
        : {
            total: sum.total + invoice.totalPaisa,
            due: sum.due + Math.max(0, invoice.totalPaisa - invoice.paidPaisa),
          },
    { total: 0, due: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {formatPaisa(totals.total)} billed · {formatPaisa(totals.due)} to collect
          </p>
        </div>
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href="/dashboard/invoices/new">New invoice</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={
              filter.key === "ALL"
                ? "/dashboard/invoices"
                : `/dashboard/invoices?status=${filter.key}`
            }
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              active === filter.key
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "bg-background text-muted-foreground hover:bg-muted",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          {invoices.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No invoices in this list.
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
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/invoices/${invoice.id}`}
                        className="font-medium hover:underline"
                      >
                        {invoice.number}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {invoice.customer?.name ?? "Walk-in"}
                      {invoice.status === "CANCELLED" ? (
                        <p className="text-xs text-red-700">
                          Cancelled: {invoice.cancelReason ?? "—"}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {formatDate(invoice.issuedAt ?? invoice.createdAt)}
                    </TableCell>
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
                    <TableCell className="text-right">
                      {formatPaisa(
                        Math.max(0, invoice.totalPaisa - invoice.paidPaisa),
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
