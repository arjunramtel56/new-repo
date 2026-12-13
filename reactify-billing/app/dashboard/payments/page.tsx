import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDateTime } from "@/lib/datetime";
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

export default async function PaymentsPage() {
  const { organization } = await requireBusiness();

  const payments = await prisma.payment.findMany({
    where: { businessId: organization.id },
    orderBy: { paidAt: "desc" },
    include: { invoice: { select: { id: true, number: true } }, order: true },
    take: 200,
  });

  const total = payments.reduce((sum, payment) => sum + payment.amountPaisa, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
        <p className="text-sm text-muted-foreground">
          {payments.length} payment(s) · {formatPaisa(total)}
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {payments.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No payments yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Document</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>{formatDateTime(payment.paidAt)}</TableCell>
                    <TableCell>
                      {payment.invoice ? (
                        <Link
                          href={`/dashboard/invoices/${payment.invoice.id}`}
                          className="font-medium hover:underline"
                        >
                          {payment.invoice.number}
                        </Link>
                      ) : payment.order ? (
                        <span>Order {payment.order.number}</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>{payment.method}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {payment.reference ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPaisa(payment.amountPaisa)}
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
