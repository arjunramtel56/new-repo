"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { nepaliFiscalYear } from "@/lib/datetime";
import { requireBusiness } from "@/lib/tenant";
import { safeErrorMessage, UserError } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(error: string): never {
  redirect(`/dashboard/returns?error=${encodeURIComponent(error)}`);
}

// Staff can log a return by hand. The customer name and order number are optional.
export async function createReturn(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const customerName = text(formData, "customerName");
  const orderId = text(formData, "orderId");
  const invoiceId = text(formData, "invoiceId");
  const reason = text(formData, "reason");
  const refundPaisa = nprToPaisa(text(formData, "refund"));
  const productId = text(formData, "productId");
  const quantity = Number(text(formData, "quantity") || 0);
  const restock = formData.get("restock") !== null;

  if (!reason) go("Write why the goods came back.");
  if (refundPaisa < 0) go("Refund cannot be negative.");
  if (!orderId && !invoiceId && !customerName) {
    go("Add the customer name, an order or an invoice.");
  }

  const product = productId
    ? await prisma.product.findFirst({
        where: { id: productId, businessId: organization.id },
        select: { id: true, name: true, pricePaisa: true },
      })
    : null;

  try {
    await prisma.$transaction(async (tx) => {
      // The order and the invoice must belong to this business.
      if (orderId) {
        const order = await tx.order.findFirst({
          where: { id: orderId, businessId: organization.id },
          select: { id: true },
        });
        if (!order) throw new UserError("Order not found in this business.");
      }
      if (invoiceId) {
        const invoice = await tx.invoice.findFirst({
          where: { id: invoiceId, businessId: organization.id },
          select: { id: true },
        });
        if (!invoice) throw new UserError("Invoice not found in this business.");
      }

      const count = await tx.returnRequest.count({
        where: {
          businessId: organization.id,
          number: { startsWith: `RTN-${nepaliFiscalYear()}-` },
        },
      });
      const number = `RTN-${nepaliFiscalYear()}-${String(count + 1).padStart(4, "0")}`;

      const customer = customerName
        ? await tx.customer.findFirst({
            where: { businessId: organization.id, name: customerName },
            select: { id: true },
          })
        : null;

      await tx.returnRequest.create({
        data: {
          businessId: organization.id,
          number,
          orderId: orderId || null,
          invoiceId: invoiceId || null,
          customerId: customer?.id ?? null,
          reason,
          refundPaisa,
          restocked: false,
          status: "REQUESTED",
          items: product
            ? {
                create: {
                  productId: product.id,
                  name: product.name,
                  quantity: quantity > 0 ? quantity : 1,
                  unitPricePaisa: product.pricePaisa,
                },
              }
            : undefined,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: "return.requested",
          entity: "return_request",
          entityId: number,
          meta: { number, restock },
        },
      });
    });
  } catch (error) {
    go(safeErrorMessage(error, "Could not save the return."));
  }

  revalidatePath("/dashboard/returns");
  redirect("/dashboard/returns");
}

// Approve, receive, refund or reject. "Receive" adds the goods back to stock
// once, and writes the stock ledger row.
export async function setReturnStatus(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const id = text(formData, "id");
  const status = text(formData, "status");

  const allowed = ["APPROVED", "REJECTED", "RECEIVED", "REFUNDED"];
  if (!allowed.includes(status)) go("Unknown return status.");

  try {
    await prisma.$transaction(async (tx) => {
      const request = await tx.returnRequest.findFirst({
        where: { id, businessId: organization.id },
        include: { items: true },
      });
      if (!request) throw new UserError("Return not found.");

      const restocking = status === "RECEIVED" && !request.restocked;

      if (restocking) {
        for (const item of request.items) {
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
              type: "RETURN",
              qtyDelta: item.quantity,
              referenceType: "return_request",
              referenceId: request.number,
              note: `Return ${request.number}`,
            },
          });
        }
      }

      await tx.returnRequest.update({
        where: { id: request.id },
        data: {
          status: status as "APPROVED",
          restocked: request.restocked || restocking,
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          actorId: session.user.id,
          action: `return.${status.toLowerCase()}`,
          entity: "return_request",
          entityId: request.number,
          meta: { restocked: restocking },
        },
      });
    });
  } catch (error) {
    go(safeErrorMessage(error, "Could not save the return."));
  }

  revalidatePath("/dashboard/returns");
  revalidatePath("/dashboard/stock");
}
