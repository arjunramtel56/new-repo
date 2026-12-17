import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { adjustStock } from "@/actions/product";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const products = await prisma.product.findMany({
    where: { businessId: organization.id, trackStock: true },
    orderBy: { stockQty: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stock</h1>
          <p className="text-sm text-muted-foreground">
            Issued invoices lower stock. Credit notes with restock add it back.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/stock/movements">Stock movements</Link>
        </Button>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>In stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Adjust</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const quantity = Number(product.stockQty);
                const lowAt = product.lowStockAt ? Number(product.lowStockAt) : 5;
                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <p className="font-medium">{product.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{product.sku}</p>
                    </TableCell>
                    <TableCell className="text-lg font-semibold">{quantity}</TableCell>
                    <TableCell>
                      {quantity <= 0 ? (
                        <Badge variant="destructive">Out of stock</Badge>
                      ) : quantity <= lowAt ? (
                        <Badge variant="secondary">Low</Badge>
                      ) : (
                        <Badge variant="outline">OK</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <form action={adjustStock} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={product.id} />
                        <Input
                          name="delta"
                          type="number"
                          step="0.001"
                          placeholder="+10 or -2"
                          aria-label="Quantity change"
                          className="w-32"
                        />
                        <Input
                          name="note"
                          placeholder="Reason"
                          aria-label="Reason"
                          required
                          maxLength={300}
                          className="w-44"
                        />
                        <Button type="submit" variant="outline" size="sm">
                          Apply
                        </Button>
                      </form>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {products.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No products track stock yet.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
