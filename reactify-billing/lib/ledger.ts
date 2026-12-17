import type { Prisma } from "@/lib/generated/prisma/client";

export type LedgerEntryType = "SALE" | "PAYMENT" | "CREDIT_NOTE" | "ADJUSTMENT";

/**
 * Add one row to the customer (udharo) ledger with the running balance.
 * A sale is positive (customer owes more). A payment is negative.
 * Call this inside the same transaction as the invoice or payment change.
 */
export async function addCustomerLedgerEntry(
  tx: Prisma.TransactionClient,
  input: {
    businessId: string;
    customerId: string;
    invoiceId?: string | null;
    type: LedgerEntryType;
    amountPaisa: number;
    note?: string | null;
    occurredAt?: Date;
  },
) {
  const last = await tx.customerLedgerEntry.findFirst({
    where: { businessId: input.businessId, customerId: input.customerId },
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    select: { balanceAfterPaisa: true },
  });

  return tx.customerLedgerEntry.create({
    data: {
      businessId: input.businessId,
      customerId: input.customerId,
      invoiceId: input.invoiceId ?? null,
      type: input.type,
      amountPaisa: input.amountPaisa,
      balanceAfterPaisa: (last?.balanceAfterPaisa ?? 0) + input.amountPaisa,
      note: input.note ?? null,
      occurredAt: input.occurredAt ?? new Date(),
    },
  });
}
