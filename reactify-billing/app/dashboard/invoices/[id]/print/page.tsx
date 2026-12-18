import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { PrintButton } from "@/components/billing/print-button";
import {
  InvoiceDocument,
  INVOICE_PAPERS,
  type InvoicePaper,
} from "@/components/billing/invoice-document";

export const dynamic = "force-dynamic";

const PAPER_ORDER: InvoicePaper[] = ["58mm", "80mm", "a5"];

function paperFor(value?: string): InvoicePaper {
  return value && value in INVOICE_PAPERS ? (value as InvoicePaper) : "80mm";
}

// Client-facing invoice print page. Only the invoice layout lives here; the
// internal invoice page and billing screens are not changed by this view.
export default async function InvoicePrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ format?: string; copy?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const { format, copy } = await searchParams;

  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    include: {
      customer: true,
      items: true,
      createdBy: true,
      payments: { orderBy: { paidAt: "asc" } },
    },
  });
  if (!invoice) notFound();

  const paper = paperFor(format);
  const paperStyle = INVOICE_PAPERS[paper];
  // The first print is the original. Later prints are marked "Copy of Original".
  const isIssued = invoice.status !== "DRAFT";
  const isCancelled = invoice.status === "CANCELLED";
  const isCopy =
    copy === "1" || (copy !== "0" && isIssued && invoice.printCount > 0);
  const base = `/dashboard/invoices/${invoice.id}/print`;

  return (
    <div className="mx-auto w-full space-y-4">
      <style>{`
        @page {
          size: ${paperStyle.pageSize};
          margin: ${paperStyle.margin};
        }
        @media print {
          .no-print { display: none !important; }
          body { background: #fff; }
          .paper {
            width: auto !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            box-shadow: none !important;
          }
        }
        .receipt { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
        .paper table { width: 100%; border-collapse: collapse; }
        .paper th, .paper td { vertical-align: top; }
      `}</style>

      <div className="no-print flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
        <PrintButton invoiceId={isIssued ? invoice.id : undefined} />

        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-sm text-muted-foreground">Paper:</span>
          {PAPER_ORDER.map((key) => (
            <Link
              key={key}
              href={`${base}?format=${key}${copy ? `&copy=${copy}` : ""}`}
              className={`rounded-md border px-2.5 py-1 text-sm ${
                key === paper
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "hover:bg-muted"
              }`}
            >
              {INVOICE_PAPERS[key].label}
            </Link>
          ))}
        </div>

        <Link
          href={`${base}?format=${paper}&copy=${isCopy ? "0" : "1"}`}
          className="text-sm underline"
        >
          {isCopy ? "Print as original" : "Print as copy"}
        </Link>

        {isIssued && invoice.printCount > 0 ? (
          <span className="text-xs text-muted-foreground">
            Printed {invoice.printCount} time{invoice.printCount === 1 ? "" : "s"}
          </span>
        ) : null}

        <Link href={`/dashboard/invoices/${invoice.id}`} className="ml-auto text-sm underline">
          Back to invoice
        </Link>

        <p className="w-full text-xs text-muted-foreground">
          {paperStyle.label} · {paperStyle.note}. In the print dialog pick the
          same paper and set scale to 100%. Use &quot;Save as PDF&quot; in the
          print dialog to download the invoice as a PDF.
        </p>
      </div>

      <InvoiceDocument
        organization={organization}
        invoice={invoice}
        paper={paper}
        isCopy={isCopy}
        isCancelled={isCancelled}
      />
    </div>
  );
}
