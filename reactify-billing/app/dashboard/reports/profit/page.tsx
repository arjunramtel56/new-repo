import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate, toDateInput } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

const SOLD = ["ISSUED", "PARTIALLY_PAID", "PAID"] as const;

// A date input is a Nepal date. Read it as the start or the end of that day.
function startOfDay(value: string) {
  return new Date(`${value}T00:00:00.000+05:45`);
}

function endOfDay(value: string) {
  return new Date(`${value}T23:59:59.999+05:45`);
}

function firstOfMonth() {
  const today = new Date();
  return toDateInput(new Date(today.getFullYear(), today.getMonth(), 1));
}

export default async function ProfitPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { from, to } = await searchParams;

  const fromValue = from && !Number.isNaN(startOfDay(from).getTime()) ? from : firstOfMonth();
  const toValue = to && !Number.isNaN(endOfDay(to).getTime()) ? to : toDateInput(new Date());
  const range = { gte: startOfDay(fromValue), lte: endOfDay(toValue) };

  const [invoices, items, expenses, creditNotes] = await Promise.all([
    prisma.invoice.findMany({
      where: { businessId: organization.id, status: { in: [...SOLD] }, issuedAt: range },
      select: { totalPaisa: true, vatPaisa: true },
    }),
    prisma.invoiceItem.findMany({
      where: {
        invoice: { businessId: organization.id, status: { in: [...SOLD] }, issuedAt: range },
      },
      select: {
        description: true,
        quantity: true,
        lineTotalPaisa: true,
        product: { select: { costPaisa: true } },
      },
    }),
    prisma.expense.findMany({
      where: { businessId: organization.id, spentAt: range },
      select: { amountPaisa: true },
    }),
    prisma.creditNote.findMany({
      where: { businessId: organization.id, issuedAt: range },
      select: { amountPaisa: true },
    }),
  ]);

  const grossSales = invoices.reduce((sum, invoice) => sum + invoice.totalPaisa, 0);
  const vat = invoices.reduce((sum, invoice) => sum + invoice.vatPaisa, 0);
  const notes = creditNotes.reduce((sum, note) => sum + note.amountPaisa, 0);
  const salesNet = grossSales - vat - notes;

  let cost = 0;
  let noCostLines = 0;
  const byItem = new Map<string, { qty: number; sales: number; cost: number }>();
  for (const item of items) {
    const qty = Number(item.quantity);
    const lineCost = item.product?.costPaisa
      ? Math.round(item.product.costPaisa * qty)
      : 0;
    if (!item.product?.costPaisa) noCostLines += 1;
    cost += lineCost;

    const row = byItem.get(item.description) ?? { qty: 0, sales: 0, cost: 0 };
    row.qty += qty;
    row.sales += item.lineTotalPaisa;
    row.cost += lineCost;
    byItem.set(item.description, row);
  }

  const expenseTotal = expenses.reduce((sum, row) => sum + row.amountPaisa, 0);
  const grossProfit = salesNet - cost;
  const netProfit = grossProfit - expenseTotal;
  const margin = salesNet > 0 ? Math.round((grossProfit / salesNet) * 100) : 0;

  const rows = [...byItem.entries()]
    .map(([name, row]) => ({ name, ...row }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10);

  const cards = [
    { label: "Sales, VAT removed", value: salesNet, note: `${invoices.length} invoice(s)` },
    { label: "Cost of goods sold", value: cost, note: `${items.length} line(s)` },
    { label: "Gross profit", value: grossProfit, note: `${margin}% margin` },
    { label: "Net profit", value: netProfit, note: "After expenses" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Profit</h1>
          <p className="text-sm text-muted-foreground">
            {formatDate(range.gte)} to {formatDate(range.lte)}. Cost comes from
            the cost price on each product today.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/reports">Back to reports</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form className="flex flex-wrap items-end gap-3">
            <div>
              <Label htmlFor="from">From</Label>
              <Input id="from" name="from" type="date" defaultValue={fromValue} />
            </div>
            <div>
              <Label htmlFor="to">To</Label>
              <Input id="to" name="to" type="date" defaultValue={toValue} />
            </div>
            <Button type="submit" variant="outline">
              Show
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{formatPaisa(card.value)}</p>
              <p className="text-xs text-muted-foreground">{card.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Working</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>Sales with VAT</TableCell>
                <TableCell className="text-right">{formatPaisa(grossSales)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Less VAT</TableCell>
                <TableCell className="text-right">- {formatPaisa(vat)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Less credit notes</TableCell>
                <TableCell className="text-right">- {formatPaisa(notes)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Less cost of goods sold</TableCell>
                <TableCell className="text-right">- {formatPaisa(cost)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Less expenses</TableCell>
                <TableCell className="text-right">- {formatPaisa(expenseTotal)}</TableCell>
              </TableRow>
              <TableRow className="font-semibold">
                <TableCell>Net profit</TableCell>
                <TableCell className="text-right">{formatPaisa(netProfit)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          {noCostLines > 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {noCostLines} sold line(s) have no cost price. Add a cost price on
              the product to get true profit.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profit by item</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No issued invoice in this date range.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Sales</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell className="text-right">{row.qty}</TableCell>
                    <TableCell className="text-right">{formatPaisa(row.sales)}</TableCell>
                    <TableCell className="text-right">{formatPaisa(row.cost)}</TableCell>
                    <TableCell className="text-right">
                      {formatPaisa(row.sales - row.cost)}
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
