import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { CartView } from "@/components/store/cart-view";

export const dynamic = "force-dynamic";

export default async function CartPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { slug } = await params;
  const { error } = await searchParams;
  const organization = await prisma.organization.findUnique({
    where: { slug },
    include: { storefront: true },
  });
  if (!organization) notFound();

  const zones = await prisma.deliveryZone.findMany({
    where: { businessId: organization.id, isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      districts: true,
      chargePaisa: true,
      freeAbovePaisa: true,
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Your cart</h1>
      <CartView
        slug={slug}
        codEnabled={organization.storefront?.codEnabled ?? false}
        esewaEnabled={organization.storefront?.esewaEnabled ?? false}
        khaltiEnabled={organization.storefront?.khaltiEnabled ?? false}
        fonepayEnabled={organization.storefront?.fonepayEnabled ?? false}
        deliveryChargePaisa={organization.storefront?.deliveryChargePaisa ?? 0}
        freeAbovePaisa={organization.storefront?.freeDeliveryAbovePaisa ?? null}
        zones={zones}
        error={error}
      />
    </div>
  );
}
