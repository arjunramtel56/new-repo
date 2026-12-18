"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { nepaliFiscalYear } from "@/lib/datetime";
import { nextDocNumber } from "@/lib/numbering";
import { requireBusiness } from "@/lib/tenant";
import { assertBilling } from "@/lib/rbac";
import { safeErrorMessage, UserError } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createCreditNote(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const invoiceId = text(formData, "invoiceId");
  const reason = text(formData, "reason");
  const restock = formData.get("restock") !== null;

  const rawAmount = text(formData, "amount");
  const wholeInvoice = formData.get("full") !== null;

  try {
    assertBilling(organization.plan);
    await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId: organization.id },
        include: { items: true, creditNotes: true },
      });
      if (!invoice) throw new UserError("Invoice not found.");
      if (invoice.status === "DRAFT") throw new UserError("Issue the invoice first.");
      if (invoice.status === "CANCELLED") throw new UserError("This invoice is cancelled.");

      const credited = invoice.creditNotes.reduce((sum, note) => sum + note.amountPaisa, 0);
      const amountPaisa = wholeInvoice
        ? Math.max(0, invoice.totalPaisa - credited)
        : nprToPaisa(rawAmount);

      if (amountPaisa <= 0) throw new UserError("Enter a credit amount.");
      if (amountPaisa > invoice.totalPaisa - credited) {
        throw new UserError("Credit is more than the invoice balance.");
      }
      if (!reason) throw new UserError("Write a reason for the credit note.");
      // All goods go back only when the whole invoice is credited. A part credit
      // is money only, so each line is not put back in stock.
      if (restock && !wholeInvoice) {
        throw new UserError(
          "Restock needs a full credit note. Use a return for part goods.",
        );
      }
      if (restock && invoice.creditNotes.some((note) => note.restocked)) {
        throw new UserError("The items of this invoice are already back in stock.");
      }

      const number = await nextDocNumber(
        tx,
        organization.id,
        "CREDIT_NOTE",
        nepaliFiscalYear(),
      );

      await tx.creditNote.create({
        data: {
          businessId: organization.id,
          invoiceId: invoice.id,
          number,
          reason,
          amountPaisa,
          restocked: restock,
          createdById: session.user.id,
          items: {
            create: invoice.items.map((item) => ({
              productId: item.productId,
              description: item.description,
              quantity: item.quantity,
              unitPricePaisa: item.unitPricePaisa,
              amountPaisa: item.lineTotalPaisa,
            })),
          },
        },
      });

      if (restock) {
        for (const item of invoice.items) {
          if (!item.productId) continue;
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
              type: "CREDIT_NOTE",
              qtyDelta: item.quantity,
              referenceType: "credit_note",
              referenceId: number,
              note: `Credit note ${number}`,
            },
          });
        }
      }

      const fullyCredited = credited + amountPaisa >= invoice.totalPaisa;
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: fullyCredited ? "CREDITED" : invoice.status },
      });

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "credit_note.issued",
          entity: "credit_note",
          entityId: invoice.id,
          meta: { number, amountPaisa },
        },
      });
    });
  } catch (error) {
    redirect(
      `/dashboard/invoices/${invoiceId}?error=${encodeURIComponent(safeErrorMessage(error, "Could not create the credit note."))}`,
    );
  }

  revalidatePath(`/dashboard/invoices/${invoiceId}`);
  revalidatePath("/dashboard/credit-notes");
  revalidatePath("/dashboard/stock");
  redirect("/dashboard/credit-notes");
}
