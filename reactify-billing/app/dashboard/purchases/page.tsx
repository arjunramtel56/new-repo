import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { createPurchase, markPurchasePaid } from "@/actions/purchase";
import { formatPaisa } from "@/lib/money";
import { formatDate, toDateInput } from "@/lib/datetime";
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

export const dynamic = "force-dynamic";

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const [purchases, products, suppliers] = await Promise.all([
    prisma.purchase.findMany({
      where: { businessId: organization.id },
      orderBy: { createdAt: "desc" },
      include: { supplier: true, items: true },
      take: 100,
    }),
    prisma.product.findMany({
      where: { businessId: organization.id, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true },
    }),
    prisma.supplier.findMany({
      where: { businessId: organization.id, isActive: true },
      orderBy: { name: "asc" },
      select: { name: true },
      take: 100,
    }),
  ]);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthTotal = purchases
    .filter((purchase) => purchase.createdAt >= monthStart)
    .reduce((sum, purchase) => sum + purchase.totalPaisa, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Purchases</h1>
        <p className="text-sm text-muted-foreground">
          Buy stock from a supplier. Stock rises and purchase VAT goes to the VAT register.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New purchase</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createPurchase} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="supplierName">Supplier</Label>
              <Input
                id="supplierName"
                name="supplierName"
                list="supplier-names"
                placeholder="Name of the supplier"
              />
              <datalist id="supplier-names">
                {suppliers.map((supplier) => (
                  <option key={supplier.name} value={supplier.name} />
                ))}
              </datalist>
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplierPan">Supplier PAN (optional)</Label>
              <Input id="supplierPan" name="supplierPan" placeholder="123456789" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="productId">Product</Label>
              <Select name="productId">
                <SelectTrigger id="productId" className="w-full">
                  <SelectValue placeholder="Choose a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} · {product.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (if not a product)</Label>
              <Input id="description" name="description" placeholder="Packing bags" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input id="quantity" name="quantity" type="number" step="0.001" defaultValue="1" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitCost">Unit cost (NPR)</Label>
              <Input id="unitCost" name="unitCost" inputMode="decimal" placeholder="850.00" required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vat">VAT (NPR, optional)</Label>
              <Input id="vat" name="vat" inputMode="decimal" placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="purchasedAt">Date</Label>
              <Input
                id="purchasedAt"
                name="purchasedAt"
                type="date"
                defaultValue={toDateInput(new Date())}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="notes">Note (optional)</Label>
              <Input id="notes" name="notes" placeholder="Bill no. from the supplier" />
            </div>

            <div className="flex items-end gap-2 pb-2">
              <input id="paid" name="paid" type="checkbox" className="size-4 rounded border-input" />
              <Label htmlFor="paid" className="font-normal">
                Paid in full
              </Label>
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Save purchase
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Purchase register</CardTitle>
          <p className="text-sm text-muted-foreground">
            This month: {formatPaisa(monthTotal)}
          </p>
        </CardHeader>
        <CardContent>
          {purchases.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No purchases yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchases.map((purchase) => (
                  <TableRow key={purchase.id}>
                    <TableCell className="font-mono text-xs">{purchase.number}</TableCell>
                    <TableCell>{purchase.supplier?.name ?? "—"}</TableCell>
                    <TableCell>
                      {purchase.items.map((item) => (
                        <p key={item.id}>
                          {item.description} × {Number(item.quantity)}
                        </p>
                      ))}
                    </TableCell>
                    <TableCell>{formatDate(purchase.purchasedAt)}</TableCell>
                    <TableCell>
                      <Badge variant={purchase.status === "PAID" ? "secondary" : "outline"}>
                        {purchase.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatPaisa(purchase.totalPaisa)}</TableCell>
                    <TableCell>
                      {purchase.status !== "PAID" ? (
                        <form action={markPurchasePaid}>
                          <input type="hidden" name="id" value={purchase.id} />
                          <Button type="submit" variant="outline" size="sm">
                            Mark paid
                          </Button>
                        </form>
                      ) : null}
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
