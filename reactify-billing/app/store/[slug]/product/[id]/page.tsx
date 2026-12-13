import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { AddToCart } from "@/components/store/add-to-cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function StoreProductPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const organization = await prisma.organization.findUnique({ where: { slug } });
  if (!organization) notFound();

  const product = await prisma.product.findFirst({
    where: { id, businessId: organization.id, isActive: true },
  });
  if (!product) notFound();

  const outOfStock = product.trackStock && Number(product.stockQty) <= 0;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/store/${slug}`}>← Back to products</Link>
      </Button>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex h-56 items-center justify-center rounded-xl border bg-muted/30 text-muted-foreground">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={product.name} className="h-full w-full rounded-xl object-cover" />
          ) : (
            "No image"
          )}
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
            {outOfStock ? <Badge variant="destructive">Out of stock</Badge> : null}
          </div>
          <p className="font-mono text-xs text-muted-foreground">SKU {product.sku}</p>
          <p className="text-2xl font-semibold">{formatPaisa(product.pricePaisa)}</p>
          <p className="text-sm text-muted-foreground">{product.description ?? ""}</p>
          {product.trackStock ? (
            <p className="text-sm text-muted-foreground">
              {Number(product.stockQty)} in stock
            </p>
          ) : null}
          {product.warrantyInfo ? (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="font-medium">Warranty</p>
              <p className="text-muted-foreground">{product.warrantyInfo}</p>
            </div>
          ) : null}
          {product.returnPolicy ? (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm">
              <p className="font-medium">Return policy</p>
              <p className="text-muted-foreground">{product.returnPolicy}</p>
            </div>
          ) : null}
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
      </div>
    </div>
  );
}
