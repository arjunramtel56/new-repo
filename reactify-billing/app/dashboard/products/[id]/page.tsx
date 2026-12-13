import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { paisaToInput } from "@/lib/money";
import { updateProduct } from "@/actions/product";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!product) notFound();

  const categories = await prisma.category.findMany({
    where: { businessId: organization.id, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Edit product</h1>
        <p className="text-sm text-muted-foreground">{product.sku}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Product details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateProduct} className="space-y-4">
            <input type="hidden" name="id" value={product.id} />
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={product.name} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price">Price (NPR)</Label>
                <Input
                  id="price"
                  name="price"
                  defaultValue={paisaToInput(product.pricePaisa)}
                  inputMode="decimal"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cost">Cost (NPR)</Label>
                <Input
                  id="cost"
                  name="cost"
                  defaultValue={product.costPaisa ? paisaToInput(product.costPaisa) : ""}
                  inputMode="decimal"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lowStock">Low stock alert at</Label>
                <Input
                  id="lowStock"
                  name="lowStock"
                  type="number"
                  defaultValue={product.lowStockAt ? Number(product.lowStockAt) : 5}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <Select name="categoryId" defaultValue={product.categoryId ?? "none"}>
                  <SelectTrigger id="categoryId" className="w-full">
                    <SelectValue placeholder="No category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL</Label>
              <Input id="imageUrl" name="imageUrl" defaultValue={product.imageUrl ?? ""} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="warrantyInfo">Warranty (shown in the store)</Label>
                <Textarea
                  id="warrantyInfo"
                  name="warrantyInfo"
                  defaultValue={product.warrantyInfo ?? ""}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="returnPolicy">Return policy (shown in the store)</Label>
                <Textarea
                  id="returnPolicy"
                  name="returnPolicy"
                  defaultValue={product.returnPolicy ?? ""}
                  rows={3}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" name="description" defaultValue={product.description ?? ""} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={product.isActive}
                className="size-4 rounded border-input"
              />
              Active
            </label>
            <div className="flex gap-2">
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Save
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/products">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
