import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { AddToCart } from "@/components/store/add-to-cart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StoreHomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const organization = await prisma.organization.findUnique({
    where: { slug },
    include: { storefront: true, storeConfig: true },
  });
  if (!organization) notFound();

  const sections = Array.isArray(organization.storeConfig?.sections)
    ? (organization.storeConfig.sections as { type?: string; title?: string; subtitle?: string; ctaLabel?: string }[])
    : [];
  const hero = sections.find((section) => section.type === "hero");
  const featured = sections.find((section) => section.type === "featured");
  const theme = (organization.storeConfig?.theme ?? {}) as { primary?: string };

  const products = await prisma.product.findMany({
    where: { businessId: organization.id, isActive: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-10">
      {hero?.title ? (
        <section
          className="rounded-xl px-6 py-10 text-white"
          style={{ backgroundColor: theme.primary ?? "#047857" }}
        >
          <h1 className="text-3xl font-semibold tracking-tight">{hero.title}</h1>
          {hero.subtitle ? <p className="mt-2 max-w-2xl opacity-90">{hero.subtitle}</p> : null}
          <Link
            href={`/store/${slug}#products`}
            className="mt-5 inline-block rounded-md bg-white px-4 py-2 text-sm font-medium text-black"
          >
            {hero.ctaLabel ?? "Shop now"}
          </Link>
        </section>
      ) : null}

      {organization.storefront?.about ? (
        <p className="max-w-2xl text-muted-foreground">{organization.storefront.about}</p>
      ) : null}

      <h2 id="products" className="text-xl font-semibold tracking-tight">
        {featured?.title ?? "Products"}
      </h2>

      {products.length === 0 ? (
        <p className="text-sm text-muted-foreground">No products in this store yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const outOfStock = product.trackStock && Number(product.stockQty) <= 0;
            return (
              <Card key={product.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col gap-3 pt-6">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/store/${slug}/product/${product.id}`}
                      className="font-medium hover:underline"
                    >
                      {product.name}
                    </Link>
                    {outOfStock ? <Badge variant="destructive">Out</Badge> : null}
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {product.description ?? ""}
                  </p>
                  <p className="text-lg font-semibold">{formatPaisa(product.pricePaisa)}</p>
                  <div className="mt-auto">
                    <AddToCart
                      slug={slug}
                      item={{
                        productId: product.id,
                        name: product.name,
                        pricePaisa: product.pricePaisa,
                      }}
                      disabled={outOfStock}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
