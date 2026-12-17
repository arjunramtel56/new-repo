"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { calcTotals, digitalVatDiscount, VAT_RATE_BP } from "@/lib/vat";
import { nepaliFiscalYear } from "@/lib/datetime";
import { nextDocNumber } from "@/lib/numbering";
import { assertWithinLimit } from "@/lib/rbac";
import { clientIp, rateLimit, waitText } from "@/lib/rate-limit";
import { deliveryChargeForDistrict, findDeliveryZone } from "@/lib/delivery";

type CartLine = { productId: string; quantity: number };

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parseCart(value: string): CartLine[] {
  try {
    const parsed = JSON.parse(value) as CartLine[];
    return parsed
      .filter((line) => line.productId && Number(line.quantity) > 0)
      .map((line) => ({
        productId: line.productId,
        quantity: Math.min(1000, Math.max(1, Number(line.quantity))),
      }));
  } catch {
    return [];
  }
}

export async function placeOrder(formData: FormData) {
  const slug = text(formData, "slug");
  const method = text(formData, "method");
  const name = text(formData, "name");
  const phone = text(formData, "phone");
  const address = text(formData, "address");
  const email = text(formData, "email");
  const district = text(formData, "district");
  const notes = text(formData, "notes");
  const cart = parseCart(String(formData.get("cart") ?? "[]"));

  const back = `/store/${slug}/cart`;

  // Stop order spam from one network or one phone number.
  const checks = await Promise.all([
    rateLimit(`order:ip:${await clientIp()}`, 10, 10 * 60 * 1000),
    phone ? rateLimit(`order:phone:${phone}`, 5, 10 * 60 * 1000) : Promise.resolve({ ok: true as const }),
  ]);
  const blocked = checks.find((check) => !check.ok);
  if (blocked && !blocked.ok) {
    redirect(
      `${back}?error=${encodeURIComponent(`Too many orders. ${waitText(blocked.retryAfterSeconds)}`)}`,
    );
  }

  const organization = await prisma.organization.findUnique({
    where: { slug },
    include: { plan: true, storefront: true },
  });
  if (!organization || !organization.storefront?.isPublished || organization.isSuspended) {
    redirect(`/store/${slug}?error=This%20store%20is%20closed.`);
  }
  if (organization.plan && !organization.plan.allowEcommerce) {
    redirect(`/store/${slug}?error=This%20store%20is%20not%20open%20for%20orders.`);
  }

  const allowed =
    (method === "COD" && organization.storefront?.codEnabled) ||
    (method === "ESEWA" && organization.storefront?.esewaEnabled) ||
    (method === "KHALTI" && organization.storefront?.khaltiEnabled && Boolean(email)) ||
    (method === "FONEPAY" && organization.storefront?.fonepayEnabled);
  if (!allowed) {
    redirect(`${back}?error=Choose%20an%20available%20payment%20method.`);
  }
  if (!name || !phone || !address || cart.length === 0) {
    redirect(`${back}?error=Fill%20name%2C%20phone%2C%20address%20and%20add%20items.`);
  }

  const products = await prisma.product.findMany({
    where: {
      businessId: organization.id,
      isActive: true,
      id: { in: cart.map((line) => line.productId) },
    },
  });

  const lines = cart.map((line) => {
    const product = products.find((item) => item.id === line.productId);
    if (!product) redirect(`${back}?error=An%20item%20is%20no%20longer%20available.`);
    if (product.trackStock && Number(product.stockQty) < line.quantity) {
      redirect(`${back}?error=${encodeURIComponent(`Not enough stock for ${product.name}.`)}`);
    }
    return {
      product,
      quantity: line.quantity,
      unitPricePaisa: product.pricePaisa,
    };
  });

  const vatRateBp = organization.vatRegistered ? VAT_RATE_BP : 0;
  // Store prices include VAT. VAT is shown for information only.
  const totals = calcTotals({
    lines: lines.map((line) => ({
      quantity: line.quantity,
      unitPricePaisa: line.unitPricePaisa,
      discountPaisa: 0,
    })),
    invoiceDiscountPaisa: 0,
    vatRateBp: 0,
  });
  const subtotalPaisa = totals.subtotalPaisa;

  // Delivery charge comes from the active zone for the chosen district.
  // With no zones, the flat storefront charge and free-delivery limit apply.
  const zones = await prisma.deliveryZone.findMany({
    where: { businessId: organization.id, isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      districts: true,
      chargePaisa: true,
      freeAbovePaisa: true,
    },
  });
  const matchedZone = zones.length > 0 ? findDeliveryZone(zones, district) : null;
  if (zones.length > 0 && !matchedZone) {
    redirect(`${back}?error=${encodeURIComponent("Choose a delivery district we serve.")}`);
  }
  const shippingPaisa =
    deliveryChargeForDistrict(zones, district, subtotalPaisa, {
      chargePaisa: organization.storefront?.deliveryChargePaisa ?? 0,
      freeAbovePaisa: organization.storefront?.freeDeliveryAbovePaisa ?? null,
    }) ?? 0;

  const couponCode = text(formData, "coupon").toUpperCase();

  let orderId = "";
  try {
    orderId = await prisma.$transaction(async (tx) => {
      const number = await nextDocNumber(tx, organization.id, "ORDER", nepaliFiscalYear());

      // A coupon is checked here, inside the transaction, so two orders cannot
      // use the last use of one code.
      let couponId: string | null = null;
      let discountPaisa = 0;
      if (couponCode) {
        const coupon = await tx.coupon.findFirst({
          where: { businessId: organization.id, code: couponCode, isActive: true },
        });
        if (!coupon) throw new Error("This coupon code is not valid.");
        const now = new Date();
        if (coupon.startsAt && coupon.startsAt > now) {
          throw new Error("This coupon is not active yet.");
        }
        if (coupon.endsAt && coupon.endsAt < now) throw new Error("This coupon has expired.");
        if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
          throw new Error("This coupon is used up.");
        }
        if (subtotalPaisa < coupon.minOrderPaisa) {
          throw new Error(
            `This coupon needs an order of at least ${(coupon.minOrderPaisa / 100).toFixed(2)} NPR.`,
          );
        }
        const raw =
          coupon.type === "PERCENT"
            ? Math.round((subtotalPaisa * coupon.valueBp) / 10000)
            : coupon.valuePaisa;
        discountPaisa = Math.min(subtotalPaisa, Math.max(0, raw));
        couponId = coupon.id;
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const amountAfterDiscount = Math.max(0, subtotalPaisa - discountPaisa);
      const vatIncludedPaisa = vatRateBp
        ? Math.round((amountAfterDiscount * vatRateBp) / (10000 + vatRateBp))
        : 0;
      // Digital wallet payments get 10% off the VAT part. Delivery is not discounted.
      const vatDiscountPaisa = ["ESEWA", "KHALTI", "FONEPAY"].includes(method)
        ? digitalVatDiscount(vatIncludedPaisa)
        : 0;
      const grandTotalPaisa = amountAfterDiscount + shippingPaisa - vatDiscountPaisa;

      let customer = await tx.customer.findFirst({
        where: { businessId: organization.id, phone },
      });
      if (!customer) {
        const customerCount = await tx.customer.count({
          where: { businessId: organization.id },
        });
        assertWithinLimit(
          organization.plan,
          "maxCustomers",
          customerCount,
          "customers",
        );
        customer = await tx.customer.create({
          data: {
            businessId: organization.id,
            name,
            phone,
            email: email || null,
            address,
          },
        });
      }

      const order = await tx.order.create({
        data: {
          businessId: organization.id,
          customerId: customer.id,
          number,
          status: "PENDING",
          paymentMethod: method as "COD" | "ESEWA" | "KHALTI" | "FONEPAY",
          couponId,
          subtotalPaisa,
          discountPaisa,
          shippingPaisa,
          totalPaisa: grandTotalPaisa,
          vatPaisa: vatIncludedPaisa,
          vatDiscountPaisa,
          shipName: name,
          shipPhone: phone,
          shipAddress: matchedZone ? `${address}, ${district}` : address,
          notes: notes || null,
          items: {
            create: lines.map((line) => ({
              productId: line.product.id,
              name: line.product.name,
              quantity: line.quantity,
              unitPricePaisa: line.unitPricePaisa,
              lineTotalPaisa: line.unitPricePaisa * line.quantity,
            })),
          },
          payments: {
            create: {
              businessId: organization.id,
              method: method as "COD" | "ESEWA" | "KHALTI" | "FONEPAY",
              status: "PENDING",
              amountPaisa: grandTotalPaisa,
            },
          },
        },
      });

      for (const line of lines) {
        if (!line.product.trackStock) continue;
        // The stock check and the decrease are one statement, so two orders
        // cannot take the same last item.
        const updated = await tx.product.updateMany({
          where: {
            id: line.product.id,
            businessId: organization.id,
            trackStock: true,
            stockQty: { gte: line.quantity },
          },
          data: { stockQty: { decrement: line.quantity } },
        });
        if (updated.count === 0) {
          throw new Error(`Not enough stock for ${line.product.name}.`);
        }
        await tx.stockMovement.create({
          data: {
            businessId: organization.id,
            productId: line.product.id,
            type: "SALE",
            qtyDelta: -line.quantity,
            referenceType: "order",
            referenceId: order.id,
          },
        });
      }

      return order.id;
    });
  } catch (error) {
    redirect(`${back}?error=${encodeURIComponent((error as Error).message || "Could not place the order.")}`);
  }

  if (method === "ESEWA") redirect(`/api/payments/esewa/initiate?orderId=${orderId}`);
  if (method === "KHALTI") redirect(`/api/payments/khalti/initiate?orderId=${orderId}`);
  redirect(`/store/${slug}/order/${orderId}`);
}
