import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { updateStorefront } from "@/actions/business";
import {
  createDeliveryZone,
  deleteDeliveryZone,
  updateLegalInfo,
  updateStoreConfig,
  updateStoreDomain,
} from "@/actions/store-config";
import { formatPaisa } from "@/lib/money";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const dynamic = "force-dynamic";

type Section = { type?: string; title?: string; subtitle?: string; ctaLabel?: string };

function sectionList(value: unknown): Section[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Section => typeof item === "object" && item !== null);
}

export default async function StorefrontSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization, role } = await requireBusiness();
  const { error } = await searchParams;

  const [storefront, config, zones] = await Promise.all([
    prisma.storefront.findUnique({ where: { businessId: organization.id } }),
    prisma.storeConfig.findUnique({ where: { businessId: organization.id } }),
    prisma.deliveryZone.findMany({
      where: { businessId: organization.id },
      orderBy: { name: "asc" },
    }),
  ]);

  if (role !== "owner") {
    return (
      <p className="text-sm text-muted-foreground">
        Only the owner can change the storefront.
      </p>
    );
  }

  const sections = sectionList(config?.sections);
  const hero = sections.find((section) => section.type === "hero");
  const featured = sections.find((section) => section.type === "featured");
  const theme = (config?.theme ?? {}) as { primary?: string };
  const seo = (config?.seo ?? {}) as { title?: string; description?: string };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Storefront</h1>
          <p className="text-sm text-muted-foreground">
            Your public shop at /store/{organization.slug}
            {organization.storeDomain ? ` and ${organization.storeDomain}` : ""}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={`/store/${organization.slug}`} target="_blank">
            Open store
          </Link>
        </Button>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Store details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateStorefront} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tagline">Tagline</Label>
              <Input id="tagline" name="tagline" defaultValue={storefront?.tagline ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="about">About</Label>
              <Textarea id="about" name="about" rows={3} defaultValue={storefront?.about ?? ""} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={storefront?.phone ?? organization.phone ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" defaultValue={storefront?.address ?? organization.address ?? ""} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="deliveryCharge">Delivery charge (NPR)</Label>
                <Input
                  id="deliveryCharge"
                  name="deliveryCharge"
                  inputMode="decimal"
                  placeholder="100"
                  defaultValue={((storefront?.deliveryChargePaisa ?? 0) / 100).toFixed(0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="freeDeliveryAbove">Free delivery above (NPR)</Label>
                <Input
                  id="freeDeliveryAbove"
                  name="freeDeliveryAbove"
                  inputMode="decimal"
                  placeholder="Leave empty for none"
                  defaultValue={
                    storefront?.freeDeliveryAbovePaisa
                      ? (storefront.freeDeliveryAbovePaisa / 100).toFixed(0)
                      : ""
                  }
                />
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isPublished"
                  defaultChecked={storefront?.isPublished ?? false}
                  className="size-4 rounded border-input"
                />
                Publish the store
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="codEnabled"
                  defaultChecked={storefront?.codEnabled ?? true}
                  className="size-4 rounded border-input"
                />
                Cash on delivery
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="esewaEnabled"
                  defaultChecked={storefront?.esewaEnabled ?? false}
                  className="size-4 rounded border-input"
                />
                eSewa
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="khaltiEnabled"
                  defaultChecked={storefront?.khaltiEnabled ?? false}
                  className="size-4 rounded border-input"
                />
                Khalti
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="fonepayEnabled"
                  defaultChecked={storefront?.fonepayEnabled ?? false}
                  className="size-4 rounded border-input"
                />
                Fonepay QR
              </label>
            </div>

            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Save storefront
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Delivery zones</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            A zone sets the delivery charge for one or more districts. Checkout uses
            the zone that matches the customer&apos;s district. If there are no zones,
            checkout uses the flat delivery charge above.
          </p>

          {zones.length === 0 ? (
            <p className="text-sm text-muted-foreground">No delivery zones yet.</p>
          ) : (
            <ul className="space-y-2">
              {zones.map((zone) => (
                <li
                  key={zone.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-md border p-3 text-sm"
                >
                  <div className="space-y-1">
                    <p className="font-medium">
                      {zone.name}
                      {!zone.isActive ? (
                        <span className="ml-2 text-xs text-muted-foreground">(paused)</span>
                      ) : null}
                    </p>
                    <p className="text-muted-foreground">{zone.districts.join(", ")}</p>
                    <p>
                      Charge: {formatPaisa(zone.chargePaisa)}
                      {zone.freeAbovePaisa !== null
                        ? ` · Free above ${formatPaisa(zone.freeAbovePaisa)}`
                        : ""}
                    </p>
                  </div>
                  <form action={deleteDeliveryZone}>
                    <input type="hidden" name="id" value={zone.id} />
                    <Button type="submit" variant="ghost" size="sm">
                      Delete
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <form action={createDeliveryZone} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="zoneName">Zone name</Label>
              <Input id="zoneName" name="name" required placeholder="Kathmandu valley" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoneDistricts">Districts (comma separated)</Label>
              <Input
                id="zoneDistricts"
                name="districts"
                required
                placeholder="Kathmandu, Lalitpur, Bhaktapur"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoneCharge">Charge (NPR)</Label>
              <Input
                id="zoneCharge"
                name="charge"
                inputMode="decimal"
                placeholder="100"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoneFreeAbove">Free above (NPR)</Label>
              <Input
                id="zoneFreeAbove"
                name="freeAbove"
                inputMode="decimal"
                placeholder="Leave empty for none"
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked
                className="size-4 rounded border-input"
              />
              Use this zone at checkout
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Add zone
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Website layout</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateStoreConfig} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="heroTitle">Hero title</Label>
              <Input id="heroTitle" name="heroTitle" defaultValue={hero?.title ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="heroSubtitle">Hero subtitle</Label>
              <Input id="heroSubtitle" name="heroSubtitle" defaultValue={hero?.subtitle ?? ""} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="heroCta">Button label</Label>
                <Input id="heroCta" name="heroCta" defaultValue={hero?.ctaLabel ?? "Shop now"} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="featuredTitle">Products heading</Label>
                <Input
                  id="featuredTitle"
                  name="featuredTitle"
                  defaultValue={featured?.title ?? "Products"}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="primaryColor">Theme colour</Label>
                <Input
                  id="primaryColor"
                  name="primaryColor"
                  type="color"
                  defaultValue={theme.primary ?? "#047857"}
                  className="h-9 w-20 p-1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seoTitle">SEO title</Label>
                <Input id="seoTitle" name="seoTitle" defaultValue={seo.title ?? organization.name} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="seoDescription">SEO description</Label>
              <Textarea
                id="seoDescription"
                name="seoDescription"
                rows={2}
                defaultValue={seo.description ?? ""}
              />
            </div>
            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Save layout
            </Button>
            <p className="text-xs text-muted-foreground">
              The layout is stored as JSON in the database. No code change is needed.
            </p>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Business and legal details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateLegalInfo} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="registrationNumber">Registration (darta) no.</Label>
              <Input
                id="registrationNumber"
                name="registrationNumber"
                defaultValue={organization.registrationNumber ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vatNumber">VAT number</Label>
              <Input id="vatNumber" name="vatNumber" defaultValue={organization.vatNumber ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ecommerceListingNo">E-commerce listing no.</Label>
              <Input
                id="ecommerceListingNo"
                name="ecommerceListingNo"
                defaultValue={organization.ecommerceListingNo ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="grievanceContact">Grievance contact</Label>
              <Input
                id="grievanceContact"
                name="grievanceContact"
                defaultValue={organization.grievanceContact ?? ""}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="outline">
                Save legal details
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Custom domain</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateStoreDomain} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="storeDomain">Domain</Label>
              <Input
                id="storeDomain"
                name="storeDomain"
                placeholder="shop.yourbusiness.com.np"
                defaultValue={organization.storeDomain ?? ""}
              />
            </div>
            <Button type="submit" variant="outline">
              Save domain
            </Button>
            <p className="text-xs text-muted-foreground">
              Custom domain is on the Pro and Business plans. Point the domain to this
              server first.
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
