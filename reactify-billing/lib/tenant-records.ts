import type { Prisma } from "@/lib/generated/prisma/client";
import { UserError } from "@/lib/errors";

/**
 * Check that every product id belongs to this business.
 * Null or empty ids are fine (manual lines have no product).
 * Throws when a product is missing or belongs to another business.
 */
export async function assertOwnProductIds(
  tx: Pick<Prisma.TransactionClient, "product">,
  businessId: string,
  productIds: (string | null | undefined)[],
  message = "A product in this list was not found.",
) {
  const ids = [...new Set(productIds.filter((id): id is string => Boolean(id)))];
  if (ids.length === 0) return;

  const owned = await tx.product.findMany({
    where: { businessId, id: { in: ids } },
    select: { id: true },
  });
  if (owned.length !== ids.length) throw new UserError(message);
}
