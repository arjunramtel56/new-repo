import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatBs } from "@/lib/nepal/bs-date";

export const dynamic = "force-dynamic";

/** Excel sales and purchase register for the VAT office. */
export async function GET() {
  const { organization } = await requireBusiness();

  const [invoices, purchases] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        businessId: organization.id,
        status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID", "CREDITED"] },
      },
      include: { customer: { select: { name: true, panNumber: true } } },
      orderBy: { issuedAt: "asc" },
    }),
    prisma.purchase.findMany({
      where: { businessId: organization.id, status: { in: ["RECEIVED", "PAID"] } },
      include: { supplier: { select: { name: true, panNumber: true } } },
      orderBy: { purchasedAt: "asc" },
    }),
  ]);

  const sales = invoices.map((invoice) => ({
    "Invoice No": invoice.number,
    "Date (BS)": formatBs(invoice.issuedAt ?? invoice.createdAt),
    "Date (AD)": (invoice.issuedAt ?? invoice.createdAt).toISOString().slice(0, 10),
    "Buyer Name": invoice.customer?.name ?? "Walk-in customer",
    "Buyer PAN": invoice.customer?.panNumber ?? "",
    "Taxable (NPR)": invoice.taxablePaisa / 100,
    "VAT (NPR)": invoice.vatPaisa / 100,
    "Total (NPR)": invoice.totalPaisa / 100,
    "Paid (NPR)": invoice.paidPaisa / 100,
    Status: invoice.status,
  }));

  const bought = purchases.map((purchase) => ({
    "Bill No": purchase.number,
    "Date (BS)": formatBs(purchase.purchasedAt),
    "Date (AD)": purchase.purchasedAt.toISOString().slice(0, 10),
    "Supplier Name": purchase.supplier?.name ?? "",
    "Supplier PAN": purchase.supplier?.panNumber ?? "",
    "Taxable (NPR)": purchase.subtotalPaisa / 100,
    "VAT (NPR)": purchase.vatPaisa / 100,
    "Total (NPR)": purchase.totalPaisa / 100,
    Status: purchase.status,
  }));

  const summary = [
    {
      Business: organization.name,
      PAN: organization.panNumber ?? "",
      "VAT registered": organization.vatRegistered ? "Yes" : "No",
      "Sales taxable (NPR)": invoices.reduce((sum, row) => sum + row.taxablePaisa, 0) / 100,
      "Output VAT (NPR)": invoices.reduce((sum, row) => sum + row.vatPaisa, 0) / 100,
      "Purchase taxable (NPR)": purchases.reduce((sum, row) => sum + row.subtotalPaisa, 0) / 100,
      "Input VAT (NPR)": purchases.reduce((sum, row) => sum + row.vatPaisa, 0) / 100,
    },
  ];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(summary), "Summary");
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.json_to_sheet(sales.length ? sales : [{ "Invoice No": "No sales yet" }]),
    "Sales Register",
  );
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.json_to_sheet(bought.length ? bought : [{ "Bill No": "No purchases yet" }]),
    "Purchase Register",
  );

  const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const fileName = `vat-register-${organization.slug}-${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
