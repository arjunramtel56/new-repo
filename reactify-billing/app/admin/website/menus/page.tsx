import { prisma } from "@/lib/db";
import { deleteMenuItem, saveMenuItem } from "@/actions/cms";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function MenusPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const menus = await prisma.menu.findMany({
    orderBy: { key: "asc" },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Menus</h1>
        <p className="text-sm text-muted-foreground">
          The header and footer menu on the public site.
        </p>
      </div>

      <ErrorAlert message={error} />

      {menus.map((menu) => (
        <Card key={menu.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {menu.label} <span className="text-sm font-normal text-muted-foreground">({menu.key})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {menu.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"
              >
                <div className="text-sm">
                  <p className="font-medium">{item.label}</p>
                  <p className="font-mono text-xs text-muted-foreground">{item.url}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  #{item.sortOrder}
                  <form action={deleteMenuItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <Button type="submit" variant="ghost" size="sm">
                      Delete
                    </Button>
                  </form>
                </div>
              </div>
            ))}

            <form action={saveMenuItem} className="grid gap-3 pt-2 sm:grid-cols-5 sm:items-end">
              <input type="hidden" name="menuId" value={menu.id} />
              <div className="space-y-2">
                <Label>Label</Label>
                <Input name="label" required />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>URL</Label>
                <Input name="url" placeholder="/pricing" required />
              </div>
              <div className="space-y-2">
                <Label>Order</Label>
                <Input name="sortOrder" type="number" defaultValue={menu.items.length + 1} />
              </div>
              <Button type="submit" variant="outline">
                Add item
              </Button>
            </form>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
