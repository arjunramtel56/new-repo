import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { ErrorAlert } from "@/components/error-alert";
import { InvoiceForm } from "@/components/billing/invoice-form";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const [products, customers] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: organization.id, isActive: true, trackStock: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true, pricePaisa: true, stockQty: true, trackStock: true },
    }),
    prisma.customer.findMany({
      where: { businessId: organization.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, panNumber: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New invoice</h1>
        <p className="text-sm text-muted-foreground">
          {organization.vatRegistered
            ? "VAT 13% is added because this business is VAT registered."
            : "This business is not VAT registered, so no VAT is added."}
        </p>
      </div>
      <ErrorAlert message={error} />
      <InvoiceForm
        products={products.map((product) => ({
          ...product,
          stockQty: product.stockQty.toString(),
        }))}
        customers={customers}
        vatRegistered={organization.vatRegistered}
      />
    </div>
  );
}
