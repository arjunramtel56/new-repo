import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { createCategory, deleteCategory, updateCategory } from "@/actions/category";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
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

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const categories = await prisma.category.findMany({
    where: { businessId: organization.id },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Group products for billing and for the online store.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a category</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createCategory} className="grid gap-3 md:grid-cols-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required placeholder="Grocery" />
            </div>
            <div>
              <Label htmlFor="imageUrl">Image URL (optional)</Label>
              <Input id="imageUrl" name="imageUrl" placeholder="https://..." />
            </div>
            <div>
              <Label htmlFor="sortOrder">Order</Label>
              <Input id="sortOrder" name="sortOrder" type="number" defaultValue="0" />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Add
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category list</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No categories yet. Add your first category above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <form action={updateCategory} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={category.id} />
                        <Input name="name" defaultValue={category.name} className="w-40" />
                        <Input
                          name="imageUrl"
                          defaultValue={category.imageUrl ?? ""}
                          placeholder="Image URL"
                          className="w-48"
                        />
                        <Input
                          name="sortOrder"
                          type="number"
                          defaultValue={category.sortOrder}
                          className="w-20"
                        />
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="isActive"
                            defaultChecked={category.isActive}
                            className="size-4 rounded border-input"
                          />
                          Active
                        </label>
                        <Button type="submit" variant="outline" size="sm">
                          Save
                        </Button>
                      </form>
                    </TableCell>
                    <TableCell>{category.sortOrder}</TableCell>
                    <TableCell>{category._count.products}</TableCell>
                    <TableCell>
                      <Badge variant={category.isActive ? "secondary" : "outline"}>
                        {category.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <form action={deleteCategory}>
                        <input type="hidden" name="id" value={category.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Delete
                        </Button>
                      </form>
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
