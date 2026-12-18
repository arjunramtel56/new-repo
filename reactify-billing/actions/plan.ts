"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { requireOwner, requireSuperAdmin } from "@/lib/tenant";
import { safeErrorMessage, UserError } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function numberOf(formData: FormData, key: string, fallback = 0) {
  const value = Number(text(formData, key));
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
}

function planData(formData: FormData) {
  const slug = text(formData, "slug")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-");

  return {
    slug,
    name: text(formData, "name"),
    description: text(formData, "description") || null,
    pricePaisa: nprToPaisa(text(formData, "price") || "0"),
    interval: text(formData, "interval") === "YEAR" ? ("YEAR" as const) : ("MONTH" as const),
    featureList: text(formData, "features")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    maxStaff: numberOf(formData, "maxStaff", 1),
    maxProducts: numberOf(formData, "maxProducts", 20),
    maxCustomers: numberOf(formData, "maxCustomers", 50),
    maxInvoicesPerMonth: numberOf(formData, "maxInvoicesPerMonth", 20),
    allowBilling: formData.get("allowBilling") !== null,
    allowEcommerce: formData.get("allowEcommerce") !== null,
    isActive: formData.get("isActive") !== null,
    sortOrder: numberOf(formData, "sortOrder"),
  };
}

export async function createPlan(formData: FormData) {
  await requireSuperAdmin();
  const data = planData(formData);
  if (!data.name || !data.slug) {
    redirect("/admin/plans/new?error=Name%20and%20slug%20are%20required.");
  }

  const exists = await prisma.plan.findUnique({ where: { slug: data.slug } });
  if (exists) redirect("/admin/plans/new?error=This%20slug%20already%20exists.");

  await prisma.plan.create({ data });
  revalidatePath("/admin/plans");
  revalidatePath("/pricing");
  redirect("/admin/plans");
}

export async function updatePlan(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  const data = planData(formData);
  const plan = await prisma.plan.findUnique({ where: { id } });
  if (!plan) redirect("/admin/plans?error=Plan%20not%20found.");

  const duplicate = await prisma.plan.findFirst({
    where: { slug: data.slug, NOT: { id } },
  });
  if (duplicate) {
    redirect(`/admin/plans/${id}?error=This%20slug%20is%20used%20by%20another%20plan.`);
  }

  await prisma.plan.update({ where: { id }, data });
  revalidatePath("/admin/plans");
  revalidatePath("/pricing");
  redirect("/admin/plans");
}

export async function assignPlan(formData: FormData) {
  const { organization } = await requireOwner();
  const planId = text(formData, "planId");

  const plan = await prisma.plan.findFirst({
    where: { id: planId, isActive: true },
  });
  if (!plan) {
    redirect("/dashboard/settings/plan?error=Plan%20not%20found.");
  }

  // An owner may move to a free plan alone. A paid plan needs payment first,
  // and only a Super Admin can switch it.
  if (plan.pricePaisa > 0) {
    redirect(
      `/dashboard/settings/plan?error=${encodeURIComponent("Paid plans need payment first. Send a request to Reactify, and a Super Admin will switch the plan.")}`,
    );
  }

  const now = new Date();
  const endsAt = new Date(now);
  if (plan.interval === "YEAR") {
    endsAt.setFullYear(endsAt.getFullYear() + 1);
  } else {
    endsAt.setMonth(endsAt.getMonth() + 1);
  }

  try {
    // Business mode and plan must match.
    if (
      organization.businessType === "ECOMMERCE" && !plan.allowEcommerce
    ) {
      throw new UserError("This plan does not include e-commerce.");
    }
    if (organization.businessType === "BILLING" && !plan.allowBilling) {
      throw new UserError("This plan does not include billing.");
    }

    await prisma.organization.update({
      where: { id: organization.id },
      data: { planId: plan.id, planStartedAt: now, planEndsAt: endsAt },
    });

    // Keep a subscription row so plan history and payments are visible.
    await prisma.subscription.updateMany({
      where: { businessId: organization.id, status: "ACTIVE" },
      data: { status: "CANCELLED", cancelledAt: now },
    });
    await prisma.subscription.create({
      data: {
        businessId: organization.id,
        planId: plan.id,
        status: "ACTIVE",
        amountPaisa: plan.pricePaisa,
        interval: plan.interval,
        currentPeriodEnd: endsAt,
      },
    });
    await prisma.auditLog.create({
      data: {
        businessId: organization.id,
        actorId: (await requireOwner()).session.user.id,
        action: "plan.changed",
        entity: "plan",
        entityId: plan.id,
        meta: { plan: plan.slug, pricePaisa: plan.pricePaisa },
      },
    });
  } catch (error) {
    redirect(
      `/dashboard/settings/plan?error=${encodeURIComponent(safeErrorMessage(error, "Could not change the plan."))}`,
    );
  }

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/settings/plan");
}

/** Super Admin only: put a business on any plan, paid or free. */
export async function setBusinessPlan(formData: FormData) {
  await requireSuperAdmin();
  const businessId = text(formData, "businessId");
  const planId = text(formData, "planId");

  const plan = await prisma.plan.findFirst({ where: { id: planId } });
  if (!plan) redirect("/admin/businesses?error=Plan%20not%20found.");

  const business = await prisma.organization.findUnique({
    where: { id: businessId },
    select: { id: true },
  });
  if (!business) redirect("/admin/businesses?error=Business%20not%20found.");

  const now = new Date();
  const endsAt = new Date(now);
  if (plan.interval === "YEAR") endsAt.setFullYear(endsAt.getFullYear() + 1);
  else endsAt.setMonth(endsAt.getMonth() + 1);

  await prisma.$transaction([
    prisma.organization.update({
      where: { id: business.id },
      data: { planId: plan.id, planStartedAt: now, planEndsAt: endsAt },
    }),
    prisma.subscription.updateMany({
      where: { businessId: business.id, status: "ACTIVE" },
      data: { status: "CANCELLED", cancelledAt: now },
    }),
    prisma.subscription.create({
      data: {
        businessId: business.id,
        planId: plan.id,
        status: "ACTIVE",
        amountPaisa: plan.pricePaisa,
        interval: plan.interval,
        currentPeriodEnd: endsAt,
      },
    }),
    prisma.auditLog.create({
      data: {
        businessId: business.id,
        action: "plan.assigned_by_admin",
        entity: "plan",
        entityId: plan.id,
        meta: { plan: plan.slug, pricePaisa: plan.pricePaisa },
      },
    }),
  ]);

  revalidatePath("/admin/businesses");
  redirect("/admin/businesses");
}
