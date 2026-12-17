import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { toDateInput } from "@/lib/datetime";
import { InvoiceForm } from "@/components/billing/invoice-form";
import { ErrorAlert } from "@/components/error-alert";

export const dynamic = "force-dynamic";

export default async function EditInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const { error } = await searchParams;

  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    include: { items: true },
  });
  if (!invoice) notFound();
  if (invoice.status !== "DRAFT") {
    redirect(`/dashboard/invoices/${id}?error=Issued%20invoices%20cannot%20be%20edited.`);
  }

  const [products, customers] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: organization.id, isActive: true },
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
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit draft {invoice.number}
        </h1>
        <p className="text-sm text-muted-foreground">
          Stock changes only when you issue the invoice.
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
        invoice={{
          id: invoice.id,
          customerId: invoice.customerId,
          notes: invoice.notes,
          discountPaisa: invoice.discountPaisa,
          dueDate: toDateInput(invoice.dueDate),
          items: invoice.items.map((item) => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity.toString(),
            unitPricePaisa: item.unitPricePaisa,
            discountPaisa: item.discountPaisa,
            taxRateBp: item.taxRateBp,
          })),
        }}
      />
    </div>
  );
}
