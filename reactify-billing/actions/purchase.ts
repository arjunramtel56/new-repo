"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { nepaliFiscalYear } from "@/lib/datetime";
import { requireBusiness } from "@/lib/tenant";
import { safeErrorMessage } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

// One purchase line per save. Stock rises, the ledger gets a row, and the
// purchase register gets a bill for the VAT report.
export async function createPurchase(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const supplierName = text(formData, "supplierName");
  const productId = text(formData, "productId");
  const quantity = Number(text(formData, "quantity") || 0);
  const unitCostPaisa = nprToPaisa(text(formData, "unitCost"));
  const vatPaisa = nprToPaisa(text(formData, "vat"));
  const paid = formData.get("paid") !== null;
  const dateText = text(formData, "purchasedAt");
  const purchasedAt = dateText ? new Date(dateText) : new Date();

  const product = productId
    ? await prisma.product.findFirst({
        where: { id: productId, businessId: organization.id },
        select: { id: true, name: true },
      })
    : null;

  const description = text(formData, "description") || product?.name || "";
  if (!description) go("/dashboard/purchases", "Choose a product or write a description.");
  if (!Number.isFinite(quantity) || quantity <= 0) {
    go("/dashboard/purchases", "Quantity must be more than zero.");
  }
  if (unitCostPaisa <= 0) go("/dashboard/purchases", "Unit cost must be more than zero.");
  if (Number.isNaN(purchasedAt.getTime())) go("/dashboard/purchases", "Enter a valid date.");

  const lineTotalPaisa = Math.round(quantity * unitCostPaisa);
  const subtotalPaisa = lineTotalPaisa;
  const totalPaisa = subtotalPaisa + vatPaisa;

  try {
    await prisma.$transaction(async (tx) => {
      const supplier = supplierName
        ? (await tx.supplier.findFirst({
            where: { businessId: organization.id, name: supplierName },
          })) ??
          (await tx.supplier.create({
            data: {
              businessId: organization.id,
              name: supplierName,
              panNumber: text(formData, "supplierPan") || null,
            },
          }))
        : null;

      const count = await tx.purchase.count({
        where: { businessId: organization.id, number: { startsWith: `PUR-${nepaliFiscalYear()}-` } },
      });
      const number = `PUR-${nepaliFiscalYear()}-${String(count + 1).padStart(4, "0")}`;

      await tx.purchase.create({
        data: {
          businessId: organization.id,
          supplierId: supplier?.id ?? null,
          number,
          status: paid ? "PAID" : "RECEIVED",
          purchasedAt,
          subtotalPaisa,
          vatPaisa,
          totalPaisa,
          paidPaisa: paid ? totalPaisa : 0,
          notes: text(formData, "notes") || null,
          createdById: session.user.id,
          items: {
            create: {
              productId: product?.id ?? null,
              description,
              quantity,
              unitCostPaisa,
              lineTotalPaisa,
            },
          },
        },
      });

      if (product) {
        await tx.product.update({
          where: { id: product.id },
          data: { stockQty: { increment: quantity }, costPaisa: unitCostPaisa },
        });
        await tx.stockMovement.create({
          data: {
            businessId: organization.id,
            productId: product.id,
            type: "PURCHASE",
            qtyDelta: quantity,
            referenceType: "purchase",
            referenceId: number,
            note: supplierName ? `Bought from ${supplierName}` : "Purchase",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "purchase.created",
          entity: "purchase",
          entityId: number,
          meta: { number, totalPaisa },
        },
      });
    });
  } catch (error) {
    go("/dashboard/purchases", safeErrorMessage(error, "Could not save the purchase."));
  }

  revalidatePath("/dashboard/purchases");
  revalidatePath("/dashboard/stock");
  revalidatePath("/dashboard/products");
  redirect("/dashboard/purchases");
}

export async function markPurchasePaid(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const purchase = await prisma.purchase.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!purchase) go("/dashboard/purchases", "Purchase not found.");

  await prisma.purchase.update({
    where: { id: purchase.id },
    data: { status: "PAID", paidPaisa: purchase.totalPaisa },
  });
  revalidatePath("/dashboard/purchases");
}
