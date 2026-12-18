"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { assertEcommerce } from "@/lib/rbac";
import { safeErrorMessage, UserError } from "@/lib/errors";

const statuses = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "COMPLETED",
  "CANCELLED",
] as const;

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function updateOrderStatus(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const status = text(formData, "status");

  try {
    assertEcommerce(organization.plan);
    if (!statuses.includes(status as (typeof statuses)[number])) {
      throw new UserError("Unknown order status.");
    }

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id, businessId: organization.id },
        include: { items: true, payments: true },
      });
      if (!order) throw new UserError("Order not found.");

      if (status === "CANCELLED" && order.status !== "CANCELLED") {
        for (const item of order.items) {
          if (!item.productId) continue;
          const product = await tx.product.findFirst({
            where: { id: item.productId, businessId: organization.id, trackStock: true },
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
              referenceType: "order",
              referenceId: order.id,
              note: "Order cancelled",
            },
          });
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: { status: status as (typeof statuses)[number] },
      });
    });
  } catch (error) {
    redirect(`/dashboard/orders/${id}?error=${encodeURIComponent(safeErrorMessage(error, "Could not update the order."))}`);
  }

  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${id}`);
  redirect(`/dashboard/orders/${id}`);
}

export async function markCodPaid(formData: FormData) {
  const { organization } = await requireBusiness();
  const orderId = text(formData, "orderId");

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, businessId: organization.id },
        include: { payments: true },
      });
      if (!order) throw new UserError("Order not found.");
      if (order.status === "CANCELLED") {
        throw new UserError("A cancelled order cannot be marked as paid.");
      }
      if (order.paymentMethod !== "COD") {
        throw new UserError("Only a cash-on-delivery order can be marked as paid here.");
      }

      const pending = order.payments.find((payment) => payment.status !== "PAID");
      if (pending) {
        await tx.payment.update({
          where: { id: pending.id },
          data: { status: "PAID", paidAt: new Date() },
        });
      }
      await tx.order.update({ where: { id: order.id }, data: { status: "COMPLETED" } });
    });
  } catch (error) {
    redirect(`/dashboard/orders/${orderId}?error=${encodeURIComponent(safeErrorMessage(error, "Could not update the order."))}`);
  }

  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  redirect(`/dashboard/orders/${orderId}`);
}
