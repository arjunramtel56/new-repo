import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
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

export default async function CreditNotesPage() {
  const { organization } = await requireBusiness();

  const notes = await prisma.creditNote.findMany({
    where: { businessId: organization.id },
    orderBy: { issuedAt: "desc" },
    include: { invoice: { select: { id: true, number: true } } },
    take: 200,
  });

  const total = notes.reduce((sum, note) => sum + note.amountPaisa, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Credit notes</h1>
        <p className="text-sm text-muted-foreground">
          {notes.length} note(s) · {formatPaisa(total)} credited
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {notes.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No credit notes yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Restocked</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notes.map((note) => (
                  <TableRow key={note.id}>
                    <TableCell className="font-medium">{note.number}</TableCell>
                    <TableCell>
                      <Link
                        href={`/dashboard/invoices/${note.invoice.id}`}
                        className="hover:underline"
                      >
                        {note.invoice.number}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{note.reason}</TableCell>
                    <TableCell>{note.restocked ? "Yes" : "No"}</TableCell>
                    <TableCell>{formatDate(note.issuedAt)}</TableCell>
                    <TableCell className="text-right font-medium">
                      - {formatPaisa(note.amountPaisa)}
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
