import { prisma } from "@/lib/db";
import { deleteBanner, saveBanner } from "@/actions/cms";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

export default async function BannersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const banners = await prisma.banner.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Banners</h1>
        <p className="text-sm text-muted-foreground">
          Active banners show on the landing page.
        </p>
      </div>

      <ErrorAlert message={error} />

      {banners.map((banner) => (
        <Card key={banner.id}>
          <CardHeader>
            <CardTitle className="text-base">{banner.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={saveBanner} className="grid gap-3 sm:grid-cols-6 sm:items-end">
              <input type="hidden" name="id" value={banner.id} />
              <div className="space-y-2 sm:col-span-2">
                <Label>Title</Label>
                <Input name="title" defaultValue={banner.title} required />
              </div>
              <div className="space-y-2 sm:col-span-3">
                <Label>Subtitle</Label>
                <Input name="subtitle" defaultValue={banner.subtitle ?? ""} />
              </div>
              <div className="space-y-2">
                <Label>Order</Label>
                <Input name="sortOrder" type="number" defaultValue={banner.sortOrder} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Button label</Label>
                <Input name="ctaLabel" defaultValue={banner.ctaLabel ?? ""} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Button link</Label>
                <Input name="ctaUrl" defaultValue={banner.ctaUrl ?? ""} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Image URL</Label>
                <Input name="imageUrl" defaultValue={banner.imageUrl ?? ""} />
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm sm:col-span-6">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={banner.isActive}
                  className="size-4 rounded border-input"
                />
                Active
              </label>
              <div className="flex gap-2 sm:col-span-6">
                <Button type="submit" size="sm" className="bg-emerald-700 hover:bg-emerald-800">
                  Save banner
                </Button>
              </div>
            </form>
            <form action={deleteBanner} className="mt-2">
              <input type="hidden" name="id" value={banner.id} />
              <Button type="submit" variant="destructive" size="sm">
                Delete
              </Button>
            </form>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a banner</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveBanner} className="grid gap-3 sm:grid-cols-6 sm:items-end">
            <div className="space-y-2 sm:col-span-2">
              <Label>Title</Label>
              <Input name="title" required />
            </div>
            <div className="space-y-2 sm:col-span-3">
              <Label>Subtitle</Label>
              <Input name="subtitle" />
            </div>
            <div className="space-y-2">
              <Label>Order</Label>
              <Input name="sortOrder" type="number" defaultValue={0} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Button label</Label>
              <Input name="ctaLabel" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Button link</Label>
              <Input name="ctaUrl" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Image URL</Label>
              <Input name="imageUrl" />
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm sm:col-span-6">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked
                className="size-4 rounded border-input"
              />
              Active
            </label>
            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800 sm:col-span-2">
              Add banner
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
