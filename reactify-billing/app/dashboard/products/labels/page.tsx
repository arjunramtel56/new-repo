import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { Barcode } from "@/components/billing/barcode";
import { PrintButton } from "@/components/billing/print-button";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const COPIES = [1, 2, 3, 6];

function copiesFor(value?: string) {
  const number = Number(value);
  return COPIES.includes(number) ? number : 1;
}

export default async function LabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ qty?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { qty } = await searchParams;
  const copies = copiesFor(qty);

  const products = await prisma.product.findMany({
    where: { businessId: organization.id, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, sku: true, pricePaisa: true },
  });

  const labels = products.flatMap((product) =>
    Array.from({ length: copies }, (_, index) => ({ ...product, index })),
  );

  return (
    <div className="space-y-4">
      <style>{`
        @page { size: A4; margin: 8mm; }
        @media print {
          .no-print { display: none !important; }
          body { background: #fff; }
          .label-sheet { gap: 3mm !important; }
          .label {
            border: 1px solid #999 !important;
            break-inside: avoid;
          }
        }
      `}</style>

      <div className="no-print flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost">
          <Link href="/dashboard/products">Back to products</Link>
        </Button>
        <PrintButton />
        <div className="flex items-center gap-1 text-sm">
          <span className="mr-1 text-muted-foreground">Copies each:</span>
          {COPIES.map((count) => (
            <Link
              key={count}
              href={`/dashboard/products/labels?qty=${count}`}
              className={`rounded-md border px-2.5 py-1 ${
                count === copies
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "hover:bg-muted"
              }`}
            >
              {count}
            </Link>
          ))}
        </div>
        <p className="w-full text-xs text-muted-foreground">
          {labels.length} label(s) for {products.length} product(s). Set A4
          paper, scale 100%, and cut on the lines. The barcode holds the SKU,
          so a scanner can search the product.
        </p>
      </div>

      {labels.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No active product. Add a product first.
        </p>
      ) : (
        <div className="label-sheet grid grid-cols-2 gap-3 bg-white p-4 print:p-0 sm:grid-cols-3">
          {labels.map((label) => (
            <div
              key={`${label.id}-${label.index}`}
              className="label flex flex-col items-center justify-center gap-1 border bg-white px-2 py-2 text-center text-black"
            >
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {organization.name}
              </p>
              <p className="line-clamp-2 text-xs font-semibold leading-tight">
                {label.name}
              </p>
              <p className="text-sm font-bold">
                NPR {(label.pricePaisa / 100).toFixed(2)}
              </p>
              <Barcode value={label.sku} height={28} width={0.9} />
              <p className="font-mono text-[10px]">{label.sku}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
