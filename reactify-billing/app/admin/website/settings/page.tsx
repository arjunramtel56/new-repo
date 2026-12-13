import { prisma } from "@/lib/db";
import { saveSiteSetting } from "@/actions/cms";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const dynamic = "force-dynamic";

type Hero = { title?: string; subtitle?: string; ctaLabel?: string; ctaUrl?: string };

export default async function WebsiteSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const heroSetting = await prisma.siteSetting.findUnique({ where: { key: "hero" } });
  const featureSetting = await prisma.siteSetting.findUnique({ where: { key: "features" } });
  const hero = (heroSetting?.value ?? {}) as Hero;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Landing page</h1>
        <p className="text-sm text-muted-foreground">
          The home page reads these values from the database.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hero</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveSiteSetting} className="space-y-4">
            <input type="hidden" name="key" value="hero" />
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue={hero.title ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subtitle">Subtitle</Label>
              <Textarea id="subtitle" name="subtitle" rows={3} defaultValue={hero.subtitle ?? ""} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ctaLabel">Button label</Label>
                <Input id="ctaLabel" name="ctaLabel" defaultValue={hero.ctaLabel ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ctaUrl">Button link</Label>
                <Input id="ctaUrl" name="ctaUrl" defaultValue={hero.ctaUrl ?? ""} />
              </div>
            </div>
            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Save hero
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Feature cards (JSON)</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveSiteSetting} className="space-y-4">
            <input type="hidden" name="key" value="features" />
            <Textarea
              name="value"
              rows={10}
              className="font-mono text-xs"
              defaultValue={JSON.stringify(featureSetting?.value ?? [], null, 2)}
            />
            <Button type="submit" variant="outline">
              Save features
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
