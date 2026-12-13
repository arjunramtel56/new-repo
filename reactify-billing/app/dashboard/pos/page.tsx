import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { PosTerminal } from "@/components/pos/pos-terminal";
import { ErrorAlert } from "@/components/error-alert";

export const dynamic = "force-dynamic";

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const [products, customers] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: organization.id, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true, pricePaisa: true, stockQty: true, trackStock: true },
    }),
    prisma.customer.findMany({
      where: { businessId: organization.id },
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true, phone: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Point of sale</h1>
        <p className="text-sm text-muted-foreground">
          Fast counter billing. Stock goes down in the same transaction as the invoice.
        </p>
      </div>

      <ErrorAlert message={error} />

      <PosTerminal
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          sku: product.sku,
          pricePaisa: product.pricePaisa,
          stockQty: Number(product.stockQty),
          trackStock: product.trackStock,
        }))}
        customers={customers}
        vatRegistered={organization.vatRegistered}
      />
    </div>
  );
}
