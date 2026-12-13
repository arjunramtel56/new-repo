"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { requireBusiness } from "@/lib/tenant";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(error: string): never {
  redirect(`/dashboard/coupons?error=${encodeURIComponent(error)}`);
}

export async function createCoupon(formData: FormData) {
  const { organization } = await requireBusiness();
  const code = text(formData, "code").toUpperCase().replace(/\s+/g, "");
  const type = text(formData, "type") === "FIXED" ? "FIXED" : "PERCENT";
  const rawValue = text(formData, "value");
  const minOrderPaisa = nprToPaisa(text(formData, "minOrder"));

  if (!code) go("Enter a coupon code.");
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) {
    go("Use 3 to 20 letters, numbers or dashes.");
  }

  const valueBp = type === "PERCENT" ? Math.round(Number(rawValue) * 100) : 0;
  const valuePaisa = type === "FIXED" ? nprToPaisa(rawValue) : 0;

  if (type === "PERCENT" && (!Number.isFinite(valueBp) || valueBp <= 0 || valueBp > 10000)) {
    go("Percent must be between 1 and 100.");
  }
  if (type === "FIXED" && valuePaisa <= 0) go("Discount must be more than zero.");

  const exists = await prisma.coupon.findUnique({
    where: { businessId_code: { businessId: organization.id, code } },
  });
  if (exists) go("This code already exists.");

  const maxUsesRaw = text(formData, "maxUses");
  const endsAtRaw = text(formData, "endsAt");

  await prisma.coupon.create({
    data: {
      businessId: organization.id,
      code,
      type: type as "PERCENT" | "FIXED",
      valueBp,
      valuePaisa,
      minOrderPaisa,
      maxUses: maxUsesRaw ? Number(maxUsesRaw) : null,
      endsAt: endsAtRaw ? new Date(endsAtRaw) : null,
    },
  });

  revalidatePath("/dashboard/coupons");
  redirect("/dashboard/coupons");
}

export async function toggleCoupon(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const coupon = await prisma.coupon.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!coupon) go("Coupon not found.");

  await prisma.coupon.update({
    where: { id: coupon.id },
    data: { isActive: !coupon.isActive },
  });
  revalidatePath("/dashboard/coupons");
}
