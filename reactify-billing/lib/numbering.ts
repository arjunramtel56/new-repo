import type { Prisma } from "./generated/prisma/client";
import type { DocType } from "./generated/prisma/enums";

const prefixes: Record<DocType, string> = {
  INVOICE: "INV",
  CREDIT_NOTE: "CN",
  ORDER: "ORD",
};

export async function nextDocNumber(
  tx: Prisma.TransactionClient,
  businessId: string,
  type: DocType,
  fiscalYear: string,
) {
  const counter = await tx.documentCounter.upsert({
    where: {
      businessId_type_fiscalYear: { businessId, type, fiscalYear },
    },
    create: {
      id: crypto.randomUUID(),
      businessId,
      type,
      fiscalYear,
      lastNumber: 1,
    },
    update: { lastNumber: { increment: 1 } },
  });

  return `${prefixes[type]}-${fiscalYear}-${String(counter.lastNumber).padStart(4, "0")}`;
}
