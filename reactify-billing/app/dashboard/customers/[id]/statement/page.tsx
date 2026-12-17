import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
import { formatBsAd } from "@/lib/nepal/bs-date";
import { PrintButton } from "@/components/billing/print-button";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function CustomerStatementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;

  const customer = await prisma.customer.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!customer) notFound();

  const entries = await prisma.customerLedgerEntry.findMany({
    where: { businessId: organization.id, customerId: customer.id },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
  });

  const balance = entries.reduce((sum, entry) => sum + entry.amountPaisa, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <style>{`
        @page { margin: 12mm; }
        @media print {
          .no-print { display: none !important; }
          body { background: #fff; }
        }
      `}</style>

      <div className="no-print flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost">
          <Link href={`/dashboard/customers/${customer.id}`}>Back to customer</Link>
        </Button>
        <PrintButton />
        <p className="w-full text-xs text-muted-foreground">
          Statement of the udharo ledger. Send it to the customer as a print or
          a PDF from the print dialog.
        </p>
      </div>

      <div className="space-y-4 border bg-white p-6 text-black shadow-sm print:border-0 print:shadow-none">
        <div className="text-center">
          <p className="text-lg font-bold">{organization.name}</p>
          {organization.address ? <p className="text-sm">{organization.address}</p> : null}
          {organization.phone ? <p className="text-sm">Phone: {organization.phone}</p> : null}
          {organization.panNumber ? <p className="text-sm">PAN: {organization.panNumber}</p> : null}
        </div>

        <div className="border-y py-2 text-center">
          <p className="font-semibold uppercase tracking-wide">Customer statement</p>
          <p className="text-sm">As on {formatBsAd(new Date())}</p>
        </div>

        <div className="text-sm">
          <p className="font-semibold">{customer.name}</p>
          {customer.phone ? <p>Phone: {customer.phone}</p> : null}
          {customer.panNumber ? <p>PAN: {customer.panNumber}</p> : null}
          {customer.address ? <p>{customer.address}</p> : null}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Detail</TableHead>
              <TableHead className="text-right">Debit</TableHead>
              <TableHead className="text-right">Credit</TableHead>
              <TableHead className="text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap">
                  {formatDate(entry.occurredAt)}
                </TableCell>
                <TableCell>
                  {entry.note ?? entry.type.replaceAll("_", " ")}
                </TableCell>
                <TableCell className="text-right">
                  {entry.amountPaisa > 0 ? formatPaisa(entry.amountPaisa) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {entry.amountPaisa < 0 ? formatPaisa(-entry.amountPaisa) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {formatPaisa(entry.balanceAfterPaisa)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm">
            No sale or payment on this account yet.
          </p>
        ) : null}

        <div className="flex justify-between border-t pt-2 text-sm font-semibold">
          <span>Balance due to {organization.name}</span>
          <span>{formatPaisa(balance)}</span>
        </div>

        <p className="text-xs">
          Debit adds to the amount the customer owes. Credit is a payment
          received. Please tell us in one week if any entry is wrong.
        </p>
      </div>
    </div>
  );
}
