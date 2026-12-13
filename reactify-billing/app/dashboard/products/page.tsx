import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { createProduct, toggleProduct } from "@/actions/product";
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

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: organization.id },
      orderBy: { name: "asc" },
      include: { category: { select: { name: true } } },
    }),
    prisma.category.findMany({
      where: { businessId: organization.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">
            Products are shared by billing and the online store.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/products/labels">Print barcode labels</Link>
        </Button>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a product</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createProduct} className="grid gap-3 md:grid-cols-6">
            <div className="md:col-span-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required placeholder="Rice 5 kg" />
            </div>
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input id="sku" name="sku" required placeholder="RICE-5KG" />
            </div>
            <div>
              <Label htmlFor="price">Price (NPR)</Label>
              <Input id="price" name="price" required placeholder="950.00" inputMode="decimal" />
            </div>
            <div>
              <Label htmlFor="stock">Stock</Label>
              <Input id="stock" name="stock" type="number" min="0" step="0.001" defaultValue="0" />
            </div>
            <div className="md:col-span-3">
              <Label htmlFor="categoryId">Category (optional)</Label>
              <Select name="categoryId">
                <SelectTrigger id="categoryId" className="w-full">
                  <SelectValue placeholder="No category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-6">
              <Label htmlFor="imageUrl">Image URL (optional)</Label>
              <Input id="imageUrl" name="imageUrl" placeholder="https://..." />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Add
              </Button>
            </div>
            <div className="md:col-span-6">
              <Label htmlFor="description">Description (optional)</Label>
              <Input id="description" name="description" />
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-6">
              <input
                type="checkbox"
                name="trackStock"
                defaultChecked
                className="size-4 rounded border-input"
              />
              Track stock for this product
            </label>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {products.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No products yet. Add your first product above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{product.category?.name ?? "—"}</TableCell>
                    <TableCell>{formatPaisa(product.pricePaisa)}</TableCell>
                    <TableCell>
                      {product.trackStock ? Number(product.stockQty) : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.isActive ? "secondary" : "outline"}>
                        {product.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/dashboard/products/${product.id}`}>Edit</Link>
                        </Button>
                        <form action={toggleProduct}>
                          <input type="hidden" name="id" value={product.id} />
                          <Button type="submit" variant="outline" size="sm">
                            {product.isActive ? "Hide" : "Show"}
                          </Button>
                        </form>
                      </div>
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
