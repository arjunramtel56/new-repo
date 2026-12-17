import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatDateTime } from "@/lib/datetime";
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

const TYPE_LABELS: Record<string, string> = {
  PURCHASE: "Purchase",
  SALE: "Sale",
  RETURN: "Return",
  ADJUSTMENT: "Adjustment",
  CREDIT_NOTE: "Credit note",
};

export default async function StockMovementsPage() {
  const { organization } = await requireBusiness();

  const movements = await prisma.stockMovement.findMany({
    where: { businessId: organization.id },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { product: { select: { name: true, sku: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stock movements</h1>
          <p className="text-sm text-muted-foreground">
            The latest 200 stock changes: sales, purchases, returns, credit notes and
            manual adjustments.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/stock">Back to stock</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead>Reason or note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => {
                const delta = Number(movement.qtyDelta);
                return (
                  <TableRow key={movement.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDateTime(movement.createdAt)}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{movement.product.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {movement.product.sku}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={movement.type === "ADJUSTMENT" ? "secondary" : "outline"}>
                        {TYPE_LABELS[movement.type] ?? movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {delta > 0 ? `+${delta}` : delta}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {movement.note ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {movements.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No stock movements yet.</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
