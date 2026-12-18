import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
import { formatBs } from "@/lib/nepal/bs-date";
import { amountInWords } from "@/lib/nepal/currency";
import { calcTotals } from "@/lib/vat";
import { Barcode } from "@/components/billing/barcode";
import { PrintButton } from "@/components/billing/print-button";
import { safeImageUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Every paper size works with any printer. The browser print dialog sends the
// page to the printer the user picks.
type PaperKey = "58mm" | "80mm" | "a5";

const PAPERS: Record<
  PaperKey,
  {
    label: string;
    note: string;
    pageSize: string;
    margin: string;
    width: string;
    body: string;
    barcodeHeight: number;
    barcodeWidth: number;
  }
> = {
  "58mm": {
    label: "58 mm",
    note: "Small till roll",
    pageSize: "58mm auto",
    margin: "2mm",
    width: "58mm",
    body: "px-1.5 py-2 text-[9px] leading-tight",
    barcodeHeight: 26,
    barcodeWidth: 0.8,
  },
  "80mm": {
    label: "80 mm",
    note: "Till roll",
    pageSize: "80mm auto",
    margin: "3mm",
    width: "80mm",
    body: "px-2 py-2 text-[11px] leading-tight",
    barcodeHeight: 30,
    barcodeWidth: 1,
  },
  a5: {
    label: "A5",
    note: "148 × 210 mm",
    pageSize: "A5",
    margin: "10mm",
    width: "148mm",
    body: "px-5 py-4 text-[11px] leading-snug",
    barcodeHeight: 34,
    barcodeWidth: 1.1,
  },
};

const PAPER_ORDER: PaperKey[] = ["58mm", "80mm", "a5"];

function paperFor(value?: string): PaperKey {
  return value && value in PAPERS ? (value as PaperKey) : "80mm";
}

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
    include: { customer: true, items: true, createdBy: true },
  });
  if (!invoice) notFound();

  const paper = paperFor(format);
  const paperStyle = PAPERS[paper];
  const roll = paper === "58mm" || paper === "80mm";
  // The first print is the original. Later prints are marked "Copy of Original".
  const isIssued = invoice.status !== "DRAFT";
  const isCancelled = invoice.status === "CANCELLED";
  const isCopy =
    copy === "1" || (copy !== "0" && isIssued && invoice.printCount > 0);
  const base = `/dashboard/invoices/${invoice.id}/print`;

  const totals = calcTotals({
    lines: invoice.items.map((item) => ({
      quantity: Number(item.quantity),
      unitPricePaisa: item.unitPricePaisa,
      discountPaisa: item.discountPaisa,
      taxRateBp: item.taxRateBp,
    })),
    invoiceDiscountPaisa: invoice.discountPaisa,
    vatRateBp: invoice.vatRateBp,
  });
  const vatLines = totals.vatLines;
  const logoUrl = safeImageUrl(organization.logo);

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
              {PAPERS[key].label}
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
          same paper and set scale to 100%. If the printer cuts the page, choose
          &quot;Fit to page&quot;.
        </p>
      </div>

      <div
        className={`paper receipt relative mx-auto border bg-white text-black shadow-sm print:shadow-none ${paperStyle.body}`}
        style={{ width: paperStyle.width, maxWidth: "100%" }}
      >
        {isCopy ? (
          <p className="mb-1 border border-black py-0.5 text-center text-[10px] font-bold uppercase tracking-wide">
            Copy of Original
          </p>
        ) : null}

        {isCancelled ? (
          <div className="mb-1 border-2 border-black py-1 text-center">
            <p className="text-base font-bold uppercase tracking-[0.3em]">
              Cancelled
            </p>
            <p className="text-[10px]">Reason: {invoice.cancelReason ?? "—"}</p>
            {invoice.cancelledAt ? (
              <p className="text-[10px]">
                Cancelled on {formatBs(invoice.cancelledAt)} ({formatDate(invoice.cancelledAt)})
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="text-center">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={organization.name}
              className="mx-auto mb-1 h-12 w-auto max-w-[60%] object-contain"
            />
          ) : null}
          <p className="text-base font-bold">{organization.name}</p>
          {organization.address ? <p>{organization.address}</p> : null}
          {organization.phone ? <p>Phone: {organization.phone}</p> : null}
          {organization.panNumber ? <p>PAN: {organization.panNumber}</p> : null}
          {organization.registrationNumber ? (
            <p>Reg. no.: {organization.registrationNumber}</p>
          ) : null}
          {organization.vatNumber ? <p>VAT no.: {organization.vatNumber}</p> : null}
          {organization.ecommerceListingNo ? (
            <p>E-commerce listing: {organization.ecommerceListingNo}</p>
          ) : null}
        </div>

        <div className="my-2 border-y border-dashed border-black py-1">
          <div className="flex justify-between gap-2">
            <span>Invoice</span>
            <span className="font-bold">{invoice.number}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Date (BS)</span>
            <span>{formatBs(invoice.issuedAt ?? invoice.createdAt)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Date (AD)</span>
            <span>{formatDate(invoice.issuedAt ?? invoice.createdAt)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Status</span>
            <span>{invoice.status.replaceAll("_", " ")}</span>
          </div>
        </div>

        <div className="mb-2">
          <p>
            <span className="font-semibold">Customer:</span>{" "}
            {invoice.customer?.name ?? "Walk-in customer"}
          </p>
          {invoice.customer?.phone ? <p>Phone: {invoice.customer.phone}</p> : null}
          {invoice.customer?.panNumber ? <p>PAN: {invoice.customer.panNumber}</p> : null}
        </div>

        <table>
          <thead>
            <tr className="border-b border-black text-left">
              <th className="py-1">Item</th>
              <th className="py-1 text-right">Qty</th>
              <th className="py-1 text-right">Rate</th>
              <th className="py-1 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id} className="border-b border-dotted border-black/40">
                <td className="py-1 pr-1">{item.description}</td>
                <td className="py-1 text-right">{Number(item.quantity)}</td>
                <td className="py-1 text-right">{(item.unitPricePaisa / 100).toFixed(2)}</td>
                <td className="py-1 text-right">{(item.lineTotalPaisa / 100).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 space-y-0.5 border-t border-black pt-1">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{(invoice.subtotalPaisa / 100).toFixed(2)}</span>
          </div>
          {invoice.discountPaisa > 0 ? (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>- {(invoice.discountPaisa / 100).toFixed(2)}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span>Taxable</span>
            <span>{(invoice.taxablePaisa / 100).toFixed(2)}</span>
          </div>
          {vatLines.length > 0 ? (
            vatLines.map((row) => (
              <div key={row.rateBp} className="flex justify-between">
                <span>VAT {row.rateBp / 100}%</span>
                <span>{(row.vatPaisa / 100).toFixed(2)}</span>
              </div>
            ))
          ) : (
            <div className="flex justify-between">
              <span>VAT {invoice.vatRateBp / 100}%</span>
              <span>0.00</span>
            </div>
          )}
          {invoice.vatDiscountPaisa > 0 ? (
            <div className="flex justify-between">
              <span>Digital payment VAT discount (10%)</span>
              <span>- {(invoice.vatDiscountPaisa / 100).toFixed(2)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-black pt-1 text-sm font-bold">
            <span>Total NPR</span>
            <span>{(invoice.totalPaisa / 100).toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Paid</span>
            <span>{(invoice.paidPaisa / 100).toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Balance</span>
            <span>{formatPaisa(Math.max(0, invoice.totalPaisa - invoice.paidPaisa))}</span>
          </div>
        </div>

        <p className="mt-2 text-[10px]">In words: {amountInWords(invoice.totalPaisa)}</p>

        {invoice.notes ? <p className="mt-1 text-[10px]">Note: {invoice.notes}</p> : null}

        <div className="mt-3 flex justify-center">
          <Barcode
            value={invoice.number}
            height={paperStyle.barcodeHeight}
            width={paperStyle.barcodeWidth}
          />
        </div>

        <p className="mt-2 text-center text-[10px]">
          {organization.grievanceContact
            ? `Grievance: ${organization.grievanceContact}`
            : "Thank you for your business."}
        </p>
        <p className="text-center text-[9px]">
          Issued by {invoice.createdBy.name} · {roll ? "Reactify Billing System" : "Reactify Billing System · Nepal"}
        </p>
      </div>
    </div>
  );
}
