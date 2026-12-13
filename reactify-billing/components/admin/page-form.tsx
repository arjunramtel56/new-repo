import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Page } from "@/lib/generated/prisma/client";

export function PageForm({
  action,
  page,
}: {
  action: (formData: FormData) => Promise<void>;
  page?: Page;
}) {
  return (
    <form action={action} className="space-y-4">
      {page ? <input type="hidden" name="id" value={page.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={page?.title ?? ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <Input id="slug" name="slug" defaultValue={page?.slug ?? ""} placeholder="about" required />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Body</Label>
        <Textarea id="body" name="body" rows={10} defaultValue={page?.body ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="seoTitle">SEO title</Label>
          <Input id="seoTitle" name="seoTitle" defaultValue={page?.seoTitle ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seoDescription">SEO description</Label>
          <Input
            id="seoDescription"
            name="seoDescription"
            defaultValue={page?.seoDescription ?? ""}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="isPublished"
          defaultChecked={page?.isPublished ?? true}
          className="size-4 rounded border-input"
        />
        Published
      </label>
      <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
        Save page
      </Button>
    </form>
  );
}
