"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  calcTotals,
  digitalVatDiscount,
  isDigitalPaymentMethod,
  VAT_RATE_BP,
  vatRateBpOf,
} from "@/lib/vat";
import { nepaliFiscalYear } from "@/lib/datetime";
import { nextDocNumber } from "@/lib/numbering";
import { requireBusiness } from "@/lib/tenant";
import { assertBilling, assertWithinLimit } from "@/lib/rbac";
import { toBs } from "@/lib/nepal/bs-date";

export type PosLine = {
  productId: string | null;
  description: string;
  quantity: number;
  unitPricePaisa: number;
  discountPaisa: number;
  taxRateBp?: number;
};

export type PosPayment = {
  method: string;
  amountPaisa: number;
  reference?: string;
};

const METHODS = ["CASH", "ESEWA", "KHALTI", "FONEPAY", "BANK", "CARD", "COD"] as const;
type Method = (typeof METHODS)[number];

function readJson<T>(value: FormDataEntryValue | null, fallback: T): T {
  if (typeof value !== "string" || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function cleanLines(raw: PosLine[], vatRegistered: boolean, defaultRateBp: number) {
  return raw
    .filter((line) => line && line.description && Number(line.quantity) > 0)
    .map((line) => ({
      productId: line.productId || null,
      description: String(line.description).slice(0, 200),
      quantity: Math.max(0, Number(line.quantity)),
      unitPricePaisa: Math.max(0, Math.round(Number(line.unitPricePaisa) || 0)),
      discountPaisa: Math.max(0, Math.round(Number(line.discountPaisa) || 0)),
      taxRateBp: vatRegistered ? vatRateBpOf(line.taxRateBp, defaultRateBp) : 0,
    }));
}

function cleanPayments(raw: PosPayment[]): PosPayment[] {
  return raw
    .filter((payment) => METHODS.includes(payment.method as Method))
    .map((payment) => ({
      method: payment.method,
      amountPaisa: Math.max(0, Math.round(Number(payment.amountPaisa) || 0)),
      reference: payment.reference?.slice(0, 120) || undefined,
    }))
    .filter((payment) => payment.amountPaisa > 0);
}

/** Shared by the POS form and the offline queue. Returns the invoice id. */
async function savePosSale(input: {
  items: PosLine[];
  payments: PosPayment[];
  customerId: string | null;
  discountPaisa: number;
  note?: string;
}) {
  const { organization, session } = await requireBusiness();
  assertBilling(organization.plan);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthCount = await prisma.invoice.count({
    where: { businessId: organization.id, createdAt: { gte: monthStart } },
  });
  assertWithinLimit(organization.plan, "maxInvoicesPerMonth", monthCount, "invoices this month");

  const vatRateBp = organization.vatRegistered ? VAT_RATE_BP : 0;
  const lines = cleanLines(input.items, organization.vatRegistered, vatRateBp);
  if (lines.length === 0) throw new Error("Add at least one item.");

  const payments = cleanPayments(input.payments);
  const totals = calcTotals({
    lines,
    invoiceDiscountPaisa: input.discountPaisa,
    vatRateBp,
  });

  let customerId: string | null = null;
  if (input.customerId) {
    const customer = await prisma.customer.findFirst({
      where: { id: input.customerId, businessId: organization.id },
      select: { id: true },
    });
    customerId = customer?.id ?? null;
  }

  // 10% off the VAT when the whole bill is paid by a digital method.
  const paidTotal = payments.reduce((sum, payment) => sum + payment.amountPaisa, 0);
  const maxVatDiscount = digitalVatDiscount(totals.vatPaisa);
  const paidAllDigital =
    payments.length > 0 &&
    payments.every((payment) => isDigitalPaymentMethod(payment.method)) &&
    paidTotal >= totals.totalPaisa - maxVatDiscount;
  const vatDiscountPaisa = paidAllDigital ? maxVatDiscount : 0;
  const totalPaisa = totals.totalPaisa - vatDiscountPaisa;
  const paidPaisa = Math.min(totalPaisa, paidTotal);
  const status = paidPaisa >= totalPaisa ? "PAID" : paidPaisa > 0 ? "PARTIALLY_PAID" : "ISSUED";
  const issuedAt = new Date();
  const fiscalYear = nepaliFiscalYear(issuedAt);

  const invoiceId = await prisma.$transaction(async (tx) => {
    const number = await nextDocNumber(tx, organization.id, "INVOICE", fiscalYear);

    const invoice = await tx.invoice.create({
      data: {
        businessId: organization.id,
        customerId,
        number,
        status,
        issuedAt,
        vatRateBp,
        subtotalPaisa: totals.subtotalPaisa,
        discountPaisa: totals.discountPaisa,
        taxablePaisa: totals.taxablePaisa,
        vatPaisa: totals.vatPaisa,
        vatDiscountPaisa,
        totalPaisa,
        paidPaisa,
        notes: input.note?.slice(0, 500) || null,
        createdById: session.user.id,
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            description: line.description,
            quantity: line.quantity,
            unitPricePaisa: line.unitPricePaisa,
            discountPaisa: line.discountPaisa,
            taxRateBp: line.taxRateBp,
            lineTotalPaisa: Math.max(0, Math.round(line.unitPricePaisa * line.quantity - line.discountPaisa)),
          })),
        },
      },
    });

    // Stock change and ledger row must succeed with the invoice or not at all.
    for (const line of lines) {
      if (!line.productId) continue;
      const updated = await tx.product.updateMany({
        where: {
          id: line.productId,
          businessId: organization.id,
          trackStock: true,
          stockQty: { gte: line.quantity },
        },
        data: { stockQty: { decrement: line.quantity } },
      });
      if (updated.count === 0) {
        const product = await tx.product.findFirst({
          where: { id: line.productId, businessId: organization.id },
          select: { name: true, trackStock: true },
        });
        if (product?.trackStock) {
          throw new Error(`Not enough stock for ${product.name}.`);
        }
      }
      await tx.stockMovement.create({
        data: {
          businessId: organization.id,
          productId: line.productId,
          type: "SALE",
          qtyDelta: -line.quantity,
          referenceType: "invoice",
          referenceId: invoice.id,
        },
      });
    }

    // Payment rows never add up to more than the bill, even if the cashier
    // typed the amount before the VAT discount.
    let unpaid = totalPaisa;
    for (const payment of payments) {
      const amountPaisa = Math.min(payment.amountPaisa, unpaid);
      if (amountPaisa <= 0) continue;
      unpaid -= amountPaisa;
      await tx.payment.create({
        data: {
          businessId: organization.id,
          invoiceId: invoice.id,
          method: payment.method as Method,
          status: "PAID",
          amountPaisa,
          reference: payment.reference,
          createdById: session.user.id,
        },
      });
    }

    if (customerId) {
      const last = await tx.customerLedgerEntry.findFirst({
        where: { businessId: organization.id, customerId },
        orderBy: { occurredAt: "desc" },
        select: { balanceAfterPaisa: true },
      });
      let balance = last?.balanceAfterPaisa ?? 0;
      balance += totalPaisa;
      await tx.customerLedgerEntry.create({
        data: {
          businessId: organization.id,
          customerId,
          invoiceId: invoice.id,
          type: "SALE",
          amountPaisa: totalPaisa,
          balanceAfterPaisa: balance,
          note: `Invoice ${number}`,
          occurredAt: issuedAt,
        },
      });
      if (paidPaisa > 0) {
        balance -= paidPaisa;
        await tx.customerLedgerEntry.create({
          data: {
            businessId: organization.id,
            customerId,
            invoiceId: invoice.id,
            type: "PAYMENT",
            amountPaisa: -paidPaisa,
            balanceAfterPaisa: balance,
            note: `Paid with ${number}`,
            occurredAt: issuedAt,
          },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        businessId: organization.id,
        actorId: session.user.id,
        action: "pos.sale",
        entity: "invoice",
        entityId: invoice.id,
        meta: {
          number,
          totalPaisa,
          vatDiscountPaisa,
          bsDate: toBs(issuedAt).label,
          methods: payments.map((payment) => payment.method),
        },
      },
    });

    return invoice.id;
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/stock");
  return invoiceId;
}

function posError(error: unknown): never {
  const message = (error as Error).message || "Could not save the sale.";
  redirect(`/dashboard/pos?error=${encodeURIComponent(message)}`);
}

export async function createPosSale(formData: FormData) {
  let invoiceId = "";
  try {
    invoiceId = await savePosSale({
      items: readJson<PosLine[]>(formData.get("items"), []),
      payments: readJson<PosPayment[]>(formData.get("payments"), []),
      customerId: String(formData.get("customerId") ?? "").trim() || null,
      discountPaisa: Math.max(0, Math.round(Number(formData.get("discountPaisa") ?? 0))),
      note: String(formData.get("note") ?? "").trim() || undefined,
    });
  } catch (error) {
    posError(error);
  }
  redirect(`/dashboard/invoices/${invoiceId}/print?copy=1`);
}

/** Called by the offline queue when the browser is online again. */
export async function syncQueuedSale(payload: string) {
  try {
    const sale = JSON.parse(payload) as {
      items: PosLine[];
      payments: PosPayment[];
      customerId: string | null;
      discountPaisa: number;
      note?: string;
    };
    const id = await savePosSale(sale);
    return { ok: true as const, invoiceId: id };
  } catch (error) {
    return { ok: false as const, message: (error as Error).message };
  }
}
