"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { nprToPaisa } from "@/lib/money";
import { calcTotals, VAT_RATE_BP, vatRateBpOf } from "@/lib/vat";
import { nepaliFiscalYear } from "@/lib/datetime";
import { nextDocNumber } from "@/lib/numbering";
import { requireBusiness } from "@/lib/tenant";
import { assertBilling, assertWithinLimit } from "@/lib/rbac";
import { addCustomerLedgerEntry } from "@/lib/ledger";
import { assertOwnProductIds } from "@/lib/tenant-records";
import { safeErrorMessage, UserError } from "@/lib/errors";

type LineInput = {
  productId?: string | null;
  description: string;
  quantity: number;
  unitPricePaisa: number;
  discountPaisa: number;
  taxRateBp?: number;
};

type RatedLine = LineInput & { taxRateBp: number };

// A line rate is 0%, 5% or 13%. A business that is not VAT registered charges 0%.
function applyRates(lines: LineInput[], vatRegistered: boolean): RatedLine[] {
  return lines.map((line) => ({
    ...line,
    taxRateBp: vatRegistered ? vatRateBpOf(line.taxRateBp, VAT_RATE_BP) : 0,
  }));
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

function parseLines(value: string): LineInput[] {
  try {
    const parsed = JSON.parse(value) as LineInput[];
    return parsed
      .filter((line) => line.description && line.quantity > 0)
      .map((line) => ({
        productId: line.productId || null,
        description: line.description,
        quantity: Math.min(1_000_000, Math.max(0, Number(line.quantity))),
        unitPricePaisa: Math.max(0, Math.round(Number(line.unitPricePaisa) || 0)),
        discountPaisa: Math.max(0, Math.round(Number(line.discountPaisa) || 0)),
        taxRateBp: line.taxRateBp === undefined ? undefined : Number(line.taxRateBp),
      }));
  } catch {
    return [];
  }
}

async function stockForProducts(
  tx: Prisma.TransactionClient,
  businessId: string,
  lines: LineInput[],
  direction: -1 | 1,
) {
      for (const line of lines) {
    if (!line.productId) continue;
    const product = await tx.product.findFirst({
      where: { id: line.productId, businessId },
      select: { id: true, stockQty: true, name: true, trackStock: true },
    });
    if (!product) throw new UserError("A product in this invoice was not found.");
    if (!product.trackStock) continue;
    const next = Number(product.stockQty) + direction * line.quantity;
    if (next < 0) {
      throw new UserError(`Not enough stock for ${product.name}.`);
    }
    await tx.product.update({
      where: { id: product.id },
      data: { stockQty: next },
    });
  }
}

export async function createInvoice(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const issue = formData.get("intent") === "issue";

  try {
    assertBilling(organization.plan);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthCount = await prisma.invoice.count({
      where: { businessId: organization.id, createdAt: { gte: monthStart } },
    });
    assertWithinLimit(
      organization.plan,
      "maxInvoicesPerMonth",
      monthCount,
      "invoices this month",
    );
  } catch (error) {
    go("/dashboard/invoices/new", safeErrorMessage(error, "Could not create the invoice."));
  }

  const parsedLines = parseLines(String(formData.get("items") ?? "[]"));
  if (parsedLines.length === 0) {
    go("/dashboard/invoices/new", "Add at least one invoice line.");
  }
  const lines = applyRates(parsedLines, organization.vatRegistered);

  const customerId = text(formData, "customerId") || null;
  if (customerId) {
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, businessId: organization.id },
      select: { id: true },
    });
    if (!customer) go("/dashboard/invoices/new", "Customer not found.");
  }

  const vatRateBp = organization.vatRegistered ? VAT_RATE_BP : 0;
  const totals = calcTotals({
    lines,
    invoiceDiscountPaisa: nprToPaisa(text(formData, "discount") || "0"),
    vatRateBp,
  });

  const dueDateRaw = text(formData, "dueDate");
  const fiscalYear = nepaliFiscalYear();

  let invoiceId = "";
  try {
    invoiceId = await prisma.$transaction(async (tx) => {
      await assertOwnProductIds(
        tx,
        organization.id,
        lines.map((line) => line.productId),
        "A product in this invoice was not found.",
      );
      const number = await nextDocNumber(
        tx,
        organization.id,
        "INVOICE",
        fiscalYear,
      );
      const invoice = await tx.invoice.create({
        data: {
          businessId: organization.id,
          customerId,
          number,
          status: issue ? "ISSUED" : "DRAFT",
          issuedAt: issue ? new Date() : null,
          dueDate: dueDateRaw ? new Date(dueDateRaw) : null,
          vatRateBp,
          subtotalPaisa: totals.subtotalPaisa,
          discountPaisa: totals.discountPaisa,
          taxablePaisa: totals.taxablePaisa,
          vatPaisa: totals.vatPaisa,
          totalPaisa: totals.totalPaisa,
          notes: text(formData, "notes") || null,
          createdById: session.user.id,
          items: {
            create: lines.map((line) => ({
              productId: line.productId,
              description: line.description,
              quantity: line.quantity,
              unitPricePaisa: line.unitPricePaisa,
              discountPaisa: line.discountPaisa,
              taxRateBp: line.taxRateBp,
              lineTotalPaisa: Math.max(
                0,
                line.unitPricePaisa * line.quantity - line.discountPaisa,
              ),
            })),
          },
        },
      });

      if (issue) {
        await stockForProducts(tx, organization.id, lines, -1);
        await tx.auditLog.create({
          data: {
            businessId: organization.id,
            actorId: session.user.id,
            action: "invoice.issued",
            entity: "invoice",
            entityId: invoice.id,
            meta: { number: invoice.number, totalPaisa: invoice.totalPaisa },
          },
        });
        if (customerId) {
          await addCustomerLedgerEntry(tx, {
            businessId: organization.id,
            customerId,
            invoiceId: invoice.id,
            type: "SALE",
            amountPaisa: invoice.totalPaisa,
            note: `Invoice ${invoice.number}`,
            occurredAt: invoice.issuedAt ?? new Date(),
          });
        }
      }
      return invoice.id;
    });
  } catch (error) {
    go("/dashboard/invoices/new", safeErrorMessage(error, "Could not create the invoice."));
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/stock");
  redirect(`/dashboard/invoices/${invoiceId}`);
}

// Drafts only. Issued invoices are locked by the database trigger.
export async function updateDraftInvoice(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const id = text(formData, "id");
  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    select: { id: true, status: true },
  });
  if (!invoice) go("/dashboard/invoices", "Invoice not found.");
  if (invoice.status !== "DRAFT") {
    go(`/dashboard/invoices/${id}`, "Issued invoices cannot be edited. Use a credit note.");
  }

  const parsedLines = parseLines(String(formData.get("items") ?? "[]"));
  if (parsedLines.length === 0) {
    go(`/dashboard/invoices/${id}`, "Add at least one invoice line.");
  }
  const lines = applyRates(parsedLines, organization.vatRegistered);

  const vatRateBp = organization.vatRegistered ? VAT_RATE_BP : 0;
  const totals = calcTotals({
    lines,
    invoiceDiscountPaisa: nprToPaisa(text(formData, "discount") || "0"),
    vatRateBp,
  });

  try {
    await prisma.$transaction(async (tx) => {
      await assertOwnProductIds(
        tx,
        organization.id,
        lines.map((line) => line.productId),
        "A product in this invoice was not found.",
      );

      const rawCustomerId = text(formData, "customerId") || null;
      let customerId: string | null = null;
      if (rawCustomerId) {
        const customer = await tx.customer.findFirst({
          where: { id: rawCustomerId, businessId: organization.id },
          select: { id: true },
        });
        if (!customer) throw new UserError("Customer not found.");
        customerId = customer.id;
      }

      await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });
      await tx.invoice.update({
        where: { id },
        data: {
          customerId,
          vatRateBp,
          subtotalPaisa: totals.subtotalPaisa,
          discountPaisa: totals.discountPaisa,
          taxablePaisa: totals.taxablePaisa,
          vatPaisa: totals.vatPaisa,
          totalPaisa: totals.totalPaisa,
          notes: text(formData, "notes") || null,
          items: {
            create: lines.map((line) => ({
              productId: line.productId,
              description: line.description,
              quantity: line.quantity,
              unitPricePaisa: line.unitPricePaisa,
              discountPaisa: line.discountPaisa,
              taxRateBp: line.taxRateBp,
              lineTotalPaisa: Math.max(
                0,
                line.unitPricePaisa * line.quantity - line.discountPaisa,
              ),
            })),
          },
        },
      });
      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "invoice.updated",
          entity: "invoice",
          entityId: id,
        },
      });
    });
  } catch (error) {
    go(`/dashboard/invoices/${id}/edit`, safeErrorMessage(error, "Could not update the invoice."));
  }

  revalidatePath(`/dashboard/invoices/${id}`);
  redirect(`/dashboard/invoices/${id}`);
}

export async function issueInvoice(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const id = text(formData, "id");

  try {
    await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id, businessId: organization.id },
        include: { items: true },
      });
      if (!invoice) throw new UserError("Invoice not found.");
      if (invoice.status !== "DRAFT") throw new UserError("This invoice is already issued.");

      const lines: LineInput[] = invoice.items.map((item) => ({
        productId: item.productId,
        description: item.description,
        quantity: Number(item.quantity),
        unitPricePaisa: item.unitPricePaisa,
        discountPaisa: item.discountPaisa,
      }));
      await stockForProducts(tx, organization.id, lines, -1);

      const issuedAt = new Date();
      const updated = await tx.invoice.update({
        where: { id },
        data: { status: "ISSUED", issuedAt },
      });

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "invoice.issued",
          entity: "invoice",
          entityId: id,
          meta: { number: updated.number, totalPaisa: updated.totalPaisa },
        },
      });

      if (invoice.customerId) {
        await addCustomerLedgerEntry(tx, {
          businessId: organization.id,
          customerId: invoice.customerId,
          invoiceId: id,
          type: "SALE",
          amountPaisa: updated.totalPaisa,
          note: `Invoice ${updated.number}`,
          occurredAt: issuedAt,
        });
      }
    });
  } catch (error) {
    go(`/dashboard/invoices/${id}`, safeErrorMessage(error, "Could not update the invoice."));
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/stock");
  redirect(`/dashboard/invoices/${id}`);
}

// Cancel an unpaid issued invoice with a reason. The number stays used and the
// bill remains in the list as CANCELLED. Paid invoices use a credit note.
export async function cancelInvoice(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const id = text(formData, "id");
  const reason = text(formData, "reason");
  const restock = formData.get("restock") !== null;
  const back = `/dashboard/invoices/${id}`;

  if (!reason) go(back, "Write a reason to cancel the invoice.");
  if (reason.length > 300) go(back, "Keep the reason under 300 characters.");

  try {
    await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id, businessId: organization.id },
        include: {
          items: true,
          payments: { select: { id: true } },
          creditNotes: { select: { id: true } },
          returns: { select: { id: true } },
        },
      });
      if (!invoice) throw new UserError("Invoice not found.");
      if (invoice.status === "DRAFT") {
        throw new UserError("Draft bills can be deleted instead of cancelled.");
      }
      if (invoice.status === "CANCELLED") {
        throw new UserError("This invoice is already cancelled.");
      }
      // A part credit note or an open return leaves the status unchanged, so
      // check the linked rows too, not only the status.
      const hasRelated =
        invoice.paidPaisa > 0 ||
        invoice.payments.length > 0 ||
        invoice.creditNotes.length > 0 ||
        invoice.returns.length > 0;
      if (hasRelated) {
        throw new UserError(
          "This invoice has a payment, return or credit note. Use a credit note instead.",
        );
      }

      const now = new Date();
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: "CANCELLED", cancelReason: reason, cancelledAt: now },
      });

      if (restock) {
        for (const item of invoice.items) {
          if (!item.productId || Number(item.quantity) <= 0) continue;
          const product = await tx.product.findFirst({
            where: { id: item.productId, businessId: organization.id, trackStock: true },
            select: { id: true },
          });
          if (!product) continue;
          await tx.product.update({
            where: { id: product.id },
            data: { stockQty: { increment: item.quantity } },
          });
          await tx.stockMovement.create({
            data: {
              businessId: organization.id,
              productId: product.id,
              type: "RETURN",
              qtyDelta: item.quantity,
              referenceType: "invoice_cancel",
              referenceId: invoice.id,
              note: `Invoice ${invoice.number} cancelled: ${reason}`,
            },
          });
        }
      }

      // Reverse the SALE row on the customer ledger, if this invoice wrote one.
      const saleEntry = invoice.customerId
        ? await tx.customerLedgerEntry.findFirst({
            where: {
              businessId: organization.id,
              invoiceId: invoice.id,
              type: "SALE",
            },
            select: { amountPaisa: true },
          })
        : null;
      if (invoice.customerId && saleEntry) {
        const last = await tx.customerLedgerEntry.findFirst({
          where: { businessId: organization.id, customerId: invoice.customerId },
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
          select: { balanceAfterPaisa: true },
        });
        const amountPaisa = Math.abs(saleEntry.amountPaisa);
        await tx.customerLedgerEntry.create({
          data: {
            businessId: organization.id,
            customerId: invoice.customerId,
            invoiceId: invoice.id,
            type: "ADJUSTMENT",
            amountPaisa: -amountPaisa,
            balanceAfterPaisa: (last?.balanceAfterPaisa ?? 0) - amountPaisa,
            note: `Invoice ${invoice.number} cancelled: ${reason}`,
            occurredAt: now,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "invoice.cancelled",
          entity: "invoice",
          entityId: invoice.id,
          meta: {
            number: invoice.number,
            reason,
            restocked: restock,
            totalPaisa: invoice.totalPaisa,
          },
        },
      });
    });
  } catch (error) {
    go(back, safeErrorMessage(error, "Could not update the invoice."));
  }

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/stock");
  revalidatePath("/dashboard");
  revalidatePath(back);
  redirect(back);
}

// Called from the print button. The first print is the original;
// a reprint is marked "Copy of Original" because printCount is above zero.
export async function markInvoicePrinted(id: string) {
  const { organization } = await requireBusiness();
  if (!id) return;
  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    select: { id: true, status: true },
  });
  if (!invoice || invoice.status === "DRAFT") return;
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: { printCount: { increment: 1 } },
  });
  revalidatePath(`/dashboard/invoices/${id}`);
}

export async function deleteDraftInvoice(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const invoice = await prisma.invoice.findFirst({
    where: { id, businessId: organization.id },
    select: { id: true, status: true },
  });
  if (!invoice) go("/dashboard/invoices", "Invoice not found.");
  if (invoice.status !== "DRAFT") {
    go(`/dashboard/invoices/${id}`, "Issued invoices cannot be deleted.");
  }

  try {
    await prisma.invoice.delete({ where: { id } });
  } catch {
    go(`/dashboard/invoices/${id}`, "This invoice cannot be deleted.");
  }
  revalidatePath("/dashboard/invoices");
  redirect("/dashboard/invoices");
}
