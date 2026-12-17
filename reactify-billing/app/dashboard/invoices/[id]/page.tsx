import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate, formatDateTime } from "@/lib/datetime";
import { calcTotals } from "@/lib/vat";
import { deleteDraftInvoice, issueInvoice } from "@/actions/invoice";
import { recordPayment } from "@/actions/payment";
import { createCreditNote } from "@/actions/credit-note";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const { error } = await searchParams;

  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    include: {
      customer: true,
      items: { include: { product: true } },
      payments: { orderBy: { paidAt: "desc" } },
      creditNotes: { orderBy: { issuedAt: "desc" } },
      createdBy: true,
    },
  });
  if (!invoice) notFound();

  const balance = Math.max(0, invoice.totalPaisa - invoice.paidPaisa);
  const isDraft = invoice.status === "DRAFT";
  const canPay = !isDraft && invoice.status !== "CREDITED" && balance > 0;
  const totals = calcTotals({
    lines: invoice.items.map((item) => ({
      quantity: Number(item.quantity),
      unitPricePaisa: item.unitPricePaisa,
      discountPaisa: item.discountPaisa,
      taxRateBp: item.taxRateBp,
    })),
    invoiceDiscountPaisa: invoice.discountPaisa,
    vatRateBp: invoice.vatRateBp,
  });
  const vatLines = totals.vatLines;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{invoice.number}</h1>
            <Badge variant="secondary">{invoice.status.replaceAll("_", " ")}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Created {formatDateTime(invoice.createdAt)} by {invoice.createdBy.name}
            {!isDraft
              ? ` · Printed ${invoice.printCount} time${invoice.printCount === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {isDraft ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/dashboard/invoices/${invoice.id}/edit`}>Edit</Link>
              </Button>
              <form action={issueInvoice}>
                <input type="hidden" name="id" value={invoice.id} />
                <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                  Issue invoice
                </Button>
              </form>
              <form action={deleteDraftInvoice}>
                <input type="hidden" name="id" value={invoice.id} />
                <Button type="submit" variant="destructive">
                  Delete
                </Button>
              </form>
            </>
          ) : null}
          {!isDraft ? (
            <>
              <Button asChild variant="outline">
                <Link href={`/dashboard/invoices/${invoice.id}/print?format=a4`}>
                  Print A4
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/dashboard/invoices/${invoice.id}/print?format=a5`}>
                  Print A5
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href={`/dashboard/invoices/${invoice.id}/print?format=80mm`}>
                  Receipt
                </Link>
              </Button>
            </>
          ) : null}
          <Button asChild variant="ghost">
            <Link href="/dashboard/invoices">Back</Link>
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardContent className="grid gap-6 pt-6 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">From</p>
            <p className="text-lg font-semibold">{organization.name}</p>
            <p className="text-sm text-muted-foreground">{organization.address ?? "—"}</p>
            <p className="text-sm text-muted-foreground">{organization.phone ?? "—"}</p>
            <p className="mt-1 text-sm">
              PAN: <span className="font-mono">{organization.panNumber ?? "—"}</span>
            </p>
            <p className="text-sm">
              VAT registered: {organization.vatRegistered ? "Yes (13%)" : "No"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Bill to</p>
            <p className="text-lg font-semibold">
              {invoice.customer?.name ?? "Walk-in customer"}
            </p>
            <p className="text-sm text-muted-foreground">
              {invoice.customer?.address ?? ""}
            </p>
            <p className="text-sm text-muted-foreground">{invoice.customer?.phone ?? ""}</p>
            {invoice.customer?.panNumber ? (
              <p className="mt-1 text-sm">
                PAN: <span className="font-mono">{invoice.customer.panNumber}</span>
              </p>
            ) : null}
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <p className="text-muted-foreground">Issued</p>
              <p>{formatDate(invoice.issuedAt)}</p>
              <p className="text-muted-foreground">Due</p>
              <p>{formatDate(invoice.dueDate)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">VAT</TableHead>
                <TableHead className="text-right">Line total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <p>{item.description}</p>
                    {item.product ? (
                      <p className="font-mono text-xs text-muted-foreground">
                        {item.product.sku}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right">{Number(item.quantity)}</TableCell>
                  <TableCell className="text-right">
                    {formatPaisa(item.unitPricePaisa)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatPaisa(item.discountPaisa)}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.taxRateBp / 100}%
                  </TableCell>
                  <TableCell className="text-right">
                    {formatPaisa(item.lineTotalPaisa)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPaisa(invoice.subtotalPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>- {formatPaisa(invoice.discountPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxable</span>
              <span>{formatPaisa(invoice.taxablePaisa)}</span>
            </div>
            {vatLines.length > 0 ? (
              vatLines.map((row) => (
                <div key={row.rateBp} className="flex justify-between">
                  <span className="text-muted-foreground">
                    VAT {row.rateBp / 100}% on {formatPaisa(row.taxablePaisa)}
                  </span>
                  <span>{formatPaisa(row.vatPaisa)}</span>
                </div>
              ))
            ) : (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  VAT {invoice.vatRateBp / 100}%
                </span>
                <span>{formatPaisa(invoice.vatPaisa)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{formatPaisa(invoice.totalPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid</span>
              <span>{formatPaisa(invoice.paidPaisa)}</span>
            </div>
            <div className="flex justify-between font-medium text-emerald-800">
              <span>Balance</span>
              <span>{formatPaisa(balance)}</span>
            </div>
          </div>

          {invoice.notes ? (
            <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
              {invoice.notes}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {isDraft ? (
        <p className="text-sm text-muted-foreground">
          This is a draft. Stock moves and the invoice locks when you issue it.
        </p>
      ) : null}

      {canPay ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record a payment</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={recordPayment} className="grid gap-3 sm:grid-cols-5 sm:items-end">
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (NPR)</Label>
                <Input
                  id="amount"
                  name="amount"
                  inputMode="decimal"
                  defaultValue={(balance / 100).toFixed(2)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Method</Label>
                <Select name="method" defaultValue="CASH">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="ESEWA">eSewa</SelectItem>
                    <SelectItem value="KHALTI">Khalti</SelectItem>
                    <SelectItem value="FONEPAY">Fonepay</SelectItem>
                    <SelectItem value="BANK">Bank transfer</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="reference">Reference (optional)</Label>
                <Input id="reference" name="reference" placeholder="Transaction id" />
              </div>
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Save payment
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {!isDraft ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Credit note</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createCreditNote} className="grid gap-3 sm:grid-cols-6 sm:items-end">
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="amount">Amount (NPR)</Label>
                <Input
                  id="amount"
                  name="amount"
                  inputMode="decimal"
                  defaultValue={(Math.max(0, invoice.totalPaisa - invoice.creditNotes.reduce((sum, note) => sum + note.amountPaisa, 0)) / 100).toFixed(2)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea id="reason" name="reason" rows={1} placeholder="Returned goods" />
              </div>
              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="restock" className="size-4 rounded border-input" />
                  Restock items
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="full" className="size-4 rounded border-input" />
                  Full invoice
                </label>
              </div>
              <Button type="submit" variant="outline">
                Create credit note
              </Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">
              A credit note is the only way to correct an issued invoice. Restock
              works with a full credit note only; use Returns for part goods.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payments</CardTitle>
          </CardHeader>
          <CardContent>
            {invoice.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {invoice.payments.map((payment) => (
                  <li key={payment.id} className="flex justify-between border-b pb-2">
                    <span>
                      {payment.method} · {formatDate(payment.paidAt)}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </span>
                    <span className="font-medium">{formatPaisa(payment.amountPaisa)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Credit notes</CardTitle>
          </CardHeader>
          <CardContent>
            {invoice.creditNotes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No credit notes.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {invoice.creditNotes.map((note) => (
                  <li key={note.id} className="flex justify-between border-b pb-2">
                    <span>
                      {note.number} · {note.reason}
                    </span>
                    <span className="font-medium">- {formatPaisa(note.amountPaisa)}</span>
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
