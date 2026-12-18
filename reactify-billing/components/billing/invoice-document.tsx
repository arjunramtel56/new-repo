import { Barcode } from "@/components/billing/barcode";
import { formatDate } from "@/lib/datetime";
import { formatAmount, amountInWords } from "@/lib/nepal/currency";
import { formatBs } from "@/lib/nepal/bs-date";
import { safeImageUrl } from "@/lib/utils";
import { splitClientInvoiceTax } from "@/lib/vat";

// Paper sizes for the client invoice. The browser print dialog sends the page
// to the printer the user picks. A5 is the full invoice; the rolls are receipts.
export type InvoicePaper = "58mm" | "80mm" | "a5";

export type InvoicePaperStyle = {
  label: string;
  note: string;
  pageSize: string;
  margin: string;
  width: string;
  body: string;
  barcodeHeight: number;
  barcodeWidth: number;
};

export const INVOICE_PAPERS: Record<InvoicePaper, InvoicePaperStyle> = {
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

export type InvoiceDocumentOrganization = {
  name: string;
  logo: string | null;
  address: string | null;
  phone: string | null;
  panNumber: string | null;
  vatNumber: string | null;
  registrationNumber: string | null;
  ecommerceListingNo: string | null;
  grievanceContact: string | null;
  vatRegistered: boolean;
};

export type InvoiceDocumentInvoice = {
  number: string;
  status: string;
  issuedAt: Date | null;
  createdAt: Date;
  dueDate: Date | null;
  vatRateBp: number;
  subtotalPaisa: number;
  discountPaisa: number;
  vatPaisa: number;
  vatDiscountPaisa: number;
  totalPaisa: number;
  paidPaisa: number;
  printCount: number;
  cancelReason: string | null;
  cancelledAt: Date | null;
  notes: string | null;
  customer: {
    name: string;
    email: string | null;
    phone: string | null;
    panNumber: string | null;
    address: string | null;
  } | null;
  items: {
    id: string;
    description: string;
    quantity: { toString(): string };
    unitPricePaisa: number;
    discountPaisa: number;
    lineTotalPaisa: number;
  }[];
  payments: {
    id: string;
    method: string;
    amountPaisa: number;
    paidAt: Date;
    reference: string | null;
  }[];
  createdBy: { name: string };
};

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

// Amounts in the totals block: plain numbers, right aligned, two decimals.
function AmountRow({
  label,
  value,
  strong = false,
  muted = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? "font-bold" : ""} ${
        muted ? "text-black/70" : ""
      }`}
    >
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

export function InvoiceDocument({
  organization,
  invoice,
  paper,
  isCopy,
  isCancelled,
}: {
  organization: InvoiceDocumentOrganization;
  invoice: InvoiceDocumentInvoice;
  paper: InvoicePaper;
  isCopy: boolean;
  isCancelled: boolean;
}) {
  const style = INVOICE_PAPERS[paper];
  const roll = paper !== "a5";
  const logoUrl = safeImageUrl(organization.logo);

  const invoiceDate = invoice.issuedAt ?? invoice.createdAt;
  const balancePaisa = Math.max(0, invoice.totalPaisa - invoice.paidPaisa);
  // Client invoice tax breakdown: 60% taxable, 40% non-taxable of the total.
  const tax = splitClientInvoiceTax(invoice.totalPaisa);
  const hasVat = invoice.vatRateBp > 0 || invoice.vatPaisa > 0;
  const vatLabel = hasVat ? `VAT (${invoice.vatRateBp / 100}%)` : "VAT (not registered)";

  const companyDetails = [
    organization.address,
    organization.phone ? `Phone: ${organization.phone}` : null,
    organization.panNumber ? `PAN: ${organization.panNumber}` : null,
    organization.registrationNumber ? `Reg. no.: ${organization.registrationNumber}` : null,
    organization.vatNumber ? `VAT no.: ${organization.vatNumber}` : null,
    organization.ecommerceListingNo
      ? `E-commerce listing: ${organization.ecommerceListingNo}`
      : null,
  ].filter(Boolean) as string[];

  const notices = (
    <>
      {isCopy ? (
        <p className="mb-1 border border-black py-0.5 text-center text-[10px] font-bold uppercase tracking-wide">
          Copy of Original
        </p>
      ) : null}
      {isCancelled ? (
        <div className="mb-1 border-2 border-black py-1 text-center">
          <p className="text-base font-bold uppercase tracking-[0.3em]">Cancelled</p>
          <p className="text-[10px]">Reason: {invoice.cancelReason ?? "—"}</p>
          {invoice.cancelledAt ? (
            <p className="text-[10px]">
              Cancelled on {formatBs(invoice.cancelledAt)} ({formatDate(invoice.cancelledAt)})
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );

  const logo = logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={organization.name}
      className={roll ? "mx-auto mb-1 h-10 w-auto max-w-[60%] object-contain" : "h-16 w-auto max-w-[110px] object-contain"}
    />
  ) : null;

  const taxBreakdown = (
    <>
      <AmountRow label="Taxable amount (60%)" value={formatAmount(tax.taxablePaisa)} />
      <AmountRow label="Non-taxable amount (40%)" value={formatAmount(tax.nonTaxablePaisa)} />
    </>
  );

  if (roll) {
    return (
      <div
        className={`paper receipt relative mx-auto border bg-white text-black shadow-sm print:shadow-none ${style.body}`}
        style={{ width: style.width, maxWidth: "100%" }}
      >
        {notices}

        <div className="text-center">
          {logo}
          <p className="text-[1.25em] font-bold uppercase">{organization.name}</p>
          {companyDetails.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>

        <div className="my-1 border-y border-dashed border-black py-0.5">
          <div className="flex justify-between gap-2">
            <span>Invoice</span>
            <span className="font-bold">{invoice.number}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Date (BS)</span>
            <span>{formatBs(invoiceDate)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Date (AD)</span>
            <span>{formatDate(invoiceDate)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Status</span>
            <span>{statusLabel(invoice.status)}</span>
          </div>
        </div>

        <div className="mb-1">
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
              <th className="py-0.5">Item</th>
              <th className="py-0.5 text-right">Qty</th>
              <th className="py-0.5 text-right">Rate</th>
              <th className="py-0.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.id} className="border-b border-dotted border-black/40">
                <td className="py-0.5 pr-1">{item.description}</td>
                <td className="py-0.5 text-right tabular-nums">
                  {Number(item.quantity)}
                </td>
                <td className="py-0.5 text-right tabular-nums">
                  {formatAmount(item.unitPricePaisa)}
                </td>
                <td className="py-0.5 text-right tabular-nums">
                  {formatAmount(item.lineTotalPaisa)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-1 space-y-0.5 border-t border-black pt-0.5">
          <AmountRow label="Subtotal" value={formatAmount(invoice.subtotalPaisa)} />
          {invoice.discountPaisa > 0 ? (
            <AmountRow label="Discount" value={`- ${formatAmount(invoice.discountPaisa)}`} />
          ) : null}
          <AmountRow label={vatLabel} value={formatAmount(invoice.vatPaisa)} />
          {invoice.vatDiscountPaisa > 0 ? (
            <AmountRow
              label="Digital VAT discount (10%)"
              value={`- ${formatAmount(invoice.vatDiscountPaisa)}`}
            />
          ) : null}
          <div className="border-t border-black pt-0.5">
            <AmountRow
              label="Total NPR"
              value={formatAmount(invoice.totalPaisa)}
              strong
            />
          </div>
          <AmountRow label="Paid" value={formatAmount(invoice.paidPaisa)} />
          <AmountRow label="Balance due" value={formatAmount(balancePaisa)} strong />
          <div className="mt-1 border-t border-dashed border-black pt-0.5">
            {taxBreakdown}
          </div>
        </div>

        <p className="mt-1">In words: {amountInWords(invoice.totalPaisa)}</p>

        {invoice.notes ? <p className="mt-1">Note: {invoice.notes}</p> : null}

        <div className="mt-2 flex justify-center">
          <Barcode
            value={invoice.number}
            height={style.barcodeHeight}
            width={style.barcodeWidth}
          />
        </div>

        <p className="mt-1 text-center">
          {organization.grievanceContact
            ? `Grievance: ${organization.grievanceContact}`
            : "Thank you for your business."}
        </p>
        <p className="text-center text-[0.9em]">
          Issued by {invoice.createdBy.name} · Reactify Billing System
        </p>
      </div>
    );
  }

  // A5 invoice sheet.
  return (
    <div
      className={`paper relative mx-auto border bg-white text-black shadow-sm print:shadow-none ${style.body}`}
      style={{ width: style.width, maxWidth: "100%" }}
    >
      {notices}

      <header className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
        <div className="flex min-w-0 items-start gap-3">
          {logo}
          <div className="min-w-0">
            <p className="text-lg font-bold uppercase leading-tight tracking-wide">
              {organization.name}
            </p>
            {companyDetails.map((line) => (
              <p key={line} className="text-[10px] leading-snug text-black/80">
                {line}
              </p>
            ))}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xl font-bold uppercase tracking-[0.2em]">Invoice</p>
          <p className="mt-1 font-mono text-sm font-semibold">{invoice.number}</p>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-black/60">
            {statusLabel(invoice.status)}
          </p>
        </div>
      </header>

      <section className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-black/60">
            Bill to
          </p>
          <p className="mt-0.5 text-[12px] font-semibold">
            {invoice.customer?.name ?? "Walk-in customer"}
          </p>
          {invoice.customer?.address ? (
            <p className="text-[10px] text-black/80">{invoice.customer.address}</p>
          ) : null}
          {invoice.customer?.phone ? (
            <p className="text-[10px] text-black/80">Phone: {invoice.customer.phone}</p>
          ) : null}
          {invoice.customer?.email ? (
            <p className="text-[10px] text-black/80">Email: {invoice.customer.email}</p>
          ) : null}
          {invoice.customer?.panNumber ? (
            <p className="text-[10px] text-black/80">PAN: {invoice.customer.panNumber}</p>
          ) : null}
        </div>

        <div className="space-y-1 rounded border border-black/30 p-2 text-[10px]">
          <div className="flex justify-between gap-2">
            <span className="text-black/70">Invoice no.</span>
            <span className="font-semibold">{invoice.number}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-black/70">Date (BS)</span>
            <span>{formatBs(invoiceDate)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-black/70">Date (AD)</span>
            <span>{formatDate(invoiceDate)}</span>
          </div>
          {invoice.dueDate ? (
            <div className="flex justify-between gap-2">
              <span className="text-black/70">Due date</span>
              <span>{formatDate(invoice.dueDate)}</span>
            </div>
          ) : null}
          <div className="flex justify-between gap-2">
            <span className="text-black/70">Payment status</span>
            <span>{balancePaisa === 0 ? "Paid" : invoice.paidPaisa > 0 ? "Part paid" : "Unpaid"}</span>
          </div>
        </div>
      </section>

      <table className="mt-4">
        <thead>
          <tr className="border-y border-black bg-black/5 text-left text-[9px] font-bold uppercase tracking-wide">
            <th className="w-6 py-1.5 pl-1">#</th>
            <th className="py-1.5">Description</th>
            <th className="py-1.5 text-right">Qty</th>
            <th className="py-1.5 text-right">Rate (NPR)</th>
            <th className="py-1.5 text-right">Discount</th>
            <th className="py-1.5 pr-1 text-right">Amount (NPR)</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, index) => (
            <tr key={item.id} className="border-b border-black/15">
              <td className="py-1.5 pl-1 text-black/70">{index + 1}</td>
              <td className="py-1.5 pr-2">{item.description}</td>
              <td className="py-1.5 text-right tabular-nums">{Number(item.quantity)}</td>
              <td className="py-1.5 text-right tabular-nums">
                {formatAmount(item.unitPricePaisa)}
              </td>
              <td className="py-1.5 text-right tabular-nums">
                {formatAmount(item.discountPaisa)}
              </td>
              <td className="py-1.5 pr-1 text-right tabular-nums">
                {formatAmount(item.lineTotalPaisa)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-4 grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-black/60">
              Amount in words
            </p>
            <p className="mt-0.5 text-[10px]">{amountInWords(invoice.totalPaisa)}</p>
          </div>

          {invoice.payments.length > 0 ? (
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-black/60">
                Payments received
              </p>
              <ul className="mt-0.5 space-y-0.5 text-[10px]">
                {invoice.payments.map((payment) => (
                  <li key={payment.id} className="flex justify-between gap-2">
                    <span>
                      {payment.method}
                      {payment.reference ? ` · ${payment.reference}` : ""} ·{" "}
                      {formatDate(payment.paidAt)}
                    </span>
                    <span className="tabular-nums">{formatAmount(payment.amountPaisa)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {invoice.notes ? (
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-black/60">
                Notes
              </p>
              <p className="mt-0.5 whitespace-pre-line text-[10px]">{invoice.notes}</p>
            </div>
          ) : null}
        </div>

        <div className="space-y-1 text-[10px]">
          <AmountRow label="Subtotal" value={formatAmount(invoice.subtotalPaisa)} />
          {invoice.discountPaisa > 0 ? (
            <AmountRow label="Discount" value={`- ${formatAmount(invoice.discountPaisa)}`} />
          ) : null}
          <AmountRow label={vatLabel} value={formatAmount(invoice.vatPaisa)} />
          {invoice.vatDiscountPaisa > 0 ? (
            <AmountRow
              label="Digital payment VAT discount (10%)"
              value={`- ${formatAmount(invoice.vatDiscountPaisa)}`}
            />
          ) : null}
          <div className="border-t border-black pt-1">
            <div className="flex justify-between gap-3 text-[13px] font-bold">
              <span>Total (NPR)</span>
              <span className="tabular-nums">{formatAmount(invoice.totalPaisa)}</span>
            </div>
          </div>
          <AmountRow label="Paid" value={formatAmount(invoice.paidPaisa)} />
          <AmountRow label="Balance due" value={formatAmount(balancePaisa)} strong />

          <div className="mt-2 rounded border border-black/40 p-2">
            <p className="text-[9px] font-bold uppercase tracking-wider text-black/60">
              Tax breakdown
            </p>
            <div className="mt-1 space-y-0.5">{taxBreakdown}</div>
            <p className="mt-1 text-[8px] leading-snug text-black/60">
              Taxable and non-taxable amounts split the invoice total 60% / 40%.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-4 border-t border-black pt-2 text-center">
        <div className="flex justify-center">
          <Barcode
            value={invoice.number}
            height={style.barcodeHeight}
            width={style.barcodeWidth}
          />
        </div>
        <p className="mt-1 text-[10px]">
          {organization.grievanceContact
            ? `Grievance: ${organization.grievanceContact}`
            : "Thank you for your business."}
        </p>
        <p className="text-[9px] text-black/60">
          Issued by {invoice.createdBy.name} · This is a computer-generated invoice.
        </p>
      </footer>
    </div>
  );
}
