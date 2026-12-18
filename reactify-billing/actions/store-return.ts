"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nepaliFiscalYear } from "@/lib/datetime";
import { clientIp, rateLimit, waitText } from "@/lib/rate-limit";
import { safeErrorMessage, UserError } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

// A customer asks for a return from the order page. Staff still approve it.
export async function requestOrderReturn(formData: FormData) {
  const slug = text(formData, "slug");
  const orderId = text(formData, "orderId");
  const phone = text(formData, "phone");
  const reason = text(formData, "reason");
  const back = `/store/${slug}/order/${orderId}`;

  const check = await rateLimit(`return:ip:${await clientIp()}`, 5, 10 * 60 * 1000);
  if (!check.ok) {
    redirect(`${back}?error=${encodeURIComponent(`Too many requests. ${waitText(check.retryAfterSeconds)}`)}`);
  }

  if (!reason) {
    redirect(`${back}?error=${encodeURIComponent("Write why you want to return the goods.")}`);
  }

  const organization = await prisma.organization.findUnique({ where: { slug } });
  if (!organization) redirect(`/store/${slug}?error=Store%20not%20found.`);

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, businessId: organization.id },
        include: { items: true },
      });
      if (!order) throw new UserError("Order not found.");
      if (order.shipPhone.trim() !== phone) {
        throw new UserError("The phone number does not match this order.");
      }
      if (!["SHIPPED", "COMPLETED"].includes(order.status)) {
        throw new UserError("You can ask for a return after the order is shipped.");
      }

      const open = await tx.returnRequest.findFirst({
        where: { orderId: order.id, businessId: organization.id },
        select: { id: true },
      });
      if (open) throw new UserError("A return is already open for this order.");

      const count = await tx.returnRequest.count({
        where: {
          businessId: organization.id,
          number: { startsWith: `RTN-${nepaliFiscalYear()}-` },
        },
      });
      const number = `RTN-${nepaliFiscalYear()}-${String(count + 1).padStart(4, "0")}`;

      await tx.returnRequest.create({
        data: {
          businessId: organization.id,
          orderId: order.id,
          customerId: order.customerId,
          number,
          status: "REQUESTED",
          reason,
          refundPaisa: order.totalPaisa,
          items: {
            create: order.items.map((item) => ({
              productId: item.productId,
              name: item.name,
              quantity: item.quantity,
              unitPricePaisa: item.unitPricePaisa,
            })),
          },
        },
      });

      await tx.auditLog.create({
        data: {
          businessId: organization.id,
          action: "return.requested_by_customer",
          entity: "return_request",
          entityId: number,
          meta: { order: order.number },
        },
      });
    });
  } catch (error) {
    redirect(`${back}?error=${encodeURIComponent(safeErrorMessage(error, "Could not request a return."))}`);
  }

  revalidatePath("/dashboard/returns");
  redirect(`${back}?returned=1`);
}
