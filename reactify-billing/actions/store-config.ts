"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwner } from "@/lib/tenant";
import { nprToPaisa } from "@/lib/money";
import type { Prisma } from "@/lib/generated/prisma/client";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

/** Storefront layout lives in the database as JSON, so the owner can change it. */
export async function updateStoreConfig(formData: FormData) {
  const { organization } = await requireOwner();

  const raw = await prisma.storeConfig.findUnique({
    where: { businessId: organization.id },
    select: { sections: true, seo: true },
  });
  const currentSections = Array.isArray(raw?.sections) ? (raw!.sections as unknown[]) : [];
  const currentSeo = (raw?.seo ?? {}) as Record<string, unknown>;

  const heroTitle = text(formData, "heroTitle");
  const heroSubtitle = text(formData, "heroSubtitle");
  const heroCta = text(formData, "heroCta") || "Shop now";
  const featuredTitle = text(formData, "featuredTitle") || "Products";

  const others = currentSections.filter((section) => {
    const type = (section as { type?: string })?.type;
    return type !== "hero" && type !== "featured";
  });

  const sections = [
    { type: "hero", title: heroTitle, subtitle: heroSubtitle, ctaLabel: heroCta },
    { type: "featured", title: featuredTitle },
    ...others,
  ].filter((section) => {
    if ((section as { type?: string }).type === "hero") return Boolean(heroTitle);
    return true;
  }) as Prisma.InputJsonValue;

  const theme = {
    primary: text(formData, "primaryColor") || "#047857",
    radius: text(formData, "radius") || "0.5rem",
  };
  const seo = {
    ...currentSeo,
    title: text(formData, "seoTitle") || organization.name,
    description: text(formData, "seoDescription") || undefined,
  };

  await prisma.storeConfig.upsert({
    where: { businessId: organization.id },
    create: { businessId: organization.id, theme, sections, seo },
    update: { theme, sections, seo },
  });

  revalidatePath("/dashboard/settings/storefront");
  revalidatePath(`/store/${organization.slug}`);
  redirect("/dashboard/settings/storefront");
}

/** Registration number, VAT number, listing number and grievance contact. */
export async function updateLegalInfo(formData: FormData) {
  const { organization } = await requireOwner();

  await prisma.organization.update({
    where: { id: organization.id },
    data: {
      registrationNumber: text(formData, "registrationNumber") || null,
      vatNumber: text(formData, "vatNumber") || null,
      ecommerceListingNo: text(formData, "ecommerceListingNo") || null,
      grievanceContact: text(formData, "grievanceContact") || null,
    },
  });

  revalidatePath("/dashboard/settings/storefront");
  revalidatePath(`/store/${organization.slug}`);
  redirect("/dashboard/settings/storefront");
}

/** Add a delivery zone for one or more districts. */
export async function createDeliveryZone(formData: FormData) {
  const { organization } = await requireOwner();
  const back = "/dashboard/settings/storefront";
  const name = text(formData, "name");
  const districts = [
    ...new Set(
      text(formData, "districts")
        .split(",")
        .map((district) => district.trim())
        .filter(Boolean),
    ),
  ];
  if (!name) {
    redirect(`${back}?error=${encodeURIComponent("Write a zone name.")}`);
  }
  if (districts.length === 0) {
    redirect(`${back}?error=${encodeURIComponent("Add at least one district.")}`);
  }

  const chargePaisa = Math.max(0, nprToPaisa(text(formData, "charge") || "0"));
  const freeRaw = text(formData, "freeAbove");
  const freeAbovePaisa = freeRaw ? nprToPaisa(freeRaw) : null;

  await prisma.deliveryZone.create({
    data: {
      businessId: organization.id,
      name,
      districts,
      chargePaisa,
      freeAbovePaisa: freeAbovePaisa && freeAbovePaisa > 0 ? freeAbovePaisa : null,
      isActive: formData.get("isActive") !== null,
    },
  });

  revalidatePath("/dashboard/settings/storefront");
  revalidatePath(`/store/${organization.slug}`);
  redirect(back);
}

export async function deleteDeliveryZone(formData: FormData) {
  const { organization } = await requireOwner();
  const id = text(formData, "id");
  await prisma.deliveryZone.deleteMany({
    where: { id, businessId: organization.id },
  });
  revalidatePath("/dashboard/settings/storefront");
  revalidatePath(`/store/${organization.slug}`);
  redirect("/dashboard/settings/storefront");
}

/** Custom domain is a Pro and Business plan feature. */
export async function updateStoreDomain(formData: FormData) {
  const { organization } = await requireOwner();
  const domain = text(formData, "storeDomain")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  if (domain && !organization.plan?.allowCustomDomain) {
    redirect(
      `/dashboard/settings/storefront?error=${encodeURIComponent("Your plan does not include a custom domain. Choose Pro or Business.")}`,
    );
  }

  if (domain) {
    const taken = await prisma.organization.findFirst({
      where: { storeDomain: domain, NOT: { id: organization.id } },
      select: { id: true },
    });
    if (taken) {
      redirect(
        `/dashboard/settings/storefront?error=${encodeURIComponent("This domain is already used by another store.")}`,
      );
    }
  }

  await prisma.organization.update({
    where: { id: organization.id },
    data: { storeDomain: domain || null },
  });

  revalidatePath("/dashboard/settings/storefront");
  redirect("/dashboard/settings/storefront");
}
