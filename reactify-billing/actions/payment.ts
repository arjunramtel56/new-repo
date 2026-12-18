"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { requireBusiness } from "@/lib/tenant";
import { assertBilling } from "@/lib/rbac";
import { addCustomerLedgerEntry } from "@/lib/ledger";
import { safeErrorMessage, UserError } from "@/lib/errors";

const methods = ["CASH", "ESEWA", "KHALTI", "FONEPAY", "BANK", "CARD"] as const;

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function recordPayment(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const invoiceId = text(formData, "invoiceId");
  const method = text(formData, "method") as (typeof methods)[number];
  const amountPaisa = nprToPaisa(text(formData, "amount"));

  if (amountPaisa <= 0) {
    redirect(`/dashboard/invoices/${invoiceId}?error=Enter%20a%20payment%20amount.`);
  }
  if (!methods.includes(method)) {
    redirect(`/dashboard/invoices/${invoiceId}?error=Choose%20a%20payment%20method.`);
  }

  try {
    assertBilling(organization.plan);
    await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, businessId: organization.id },
        select: {
          id: true,
          number: true,
          customerId: true,
          totalPaisa: true,
          paidPaisa: true,
          status: true,
        },
      });
      if (!invoice) throw new UserError("Invoice not found.");
      if (
        invoice.status === "DRAFT" ||
        invoice.status === "CREDITED" ||
        invoice.status === "CANCELLED"
      ) {
        throw new UserError("Only issued, open invoices take payments.");
      }

      const balance = invoice.totalPaisa - invoice.paidPaisa;
      if (amountPaisa > balance) {
        throw new UserError("Payment is more than the balance.");
      }

      await tx.payment.create({
        data: {
          businessId: organization.id,
          invoiceId: invoice.id,
          method,
          status: "PAID",
          amountPaisa,
          reference: text(formData, "reference") || null,
          createdById: session.user.id,
        },
      });

      const paid = invoice.paidPaisa + amountPaisa;
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          paidPaisa: paid,
          status: paid >= invoice.totalPaisa ? "PAID" : "PARTIALLY_PAID",
        },
      });

      if (invoice.customerId) {
        await addCustomerLedgerEntry(tx, {
          businessId: organization.id,
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          type: "PAYMENT",
          amountPaisa: -amountPaisa,
          note: `Payment for ${invoice.number}`,
        });
      }
    });
  } catch (error) {
    redirect(
      `/dashboard/invoices/${invoiceId}?error=${encodeURIComponent(safeErrorMessage(error, "Could not record the payment."))}`,
    );
  }

  revalidatePath(`/dashboard/invoices/${invoiceId}`);
  revalidatePath("/dashboard/payments");
  redirect(`/dashboard/invoices/${invoiceId}`);
}
