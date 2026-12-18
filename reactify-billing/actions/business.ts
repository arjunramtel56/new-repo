"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { requireBusiness, requireOwner } from "@/lib/tenant";
import { safeImageUrl } from "@/lib/utils";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

// Empty means "no limit" for the free-delivery threshold.
function optionalPaisa(value: string) {
  if (!value) return null;
  const paisa = nprToPaisa(value);
  return paisa > 0 ? paisa : null;
}

export async function updateBusiness(formData: FormData) {
  const { organization } = await requireOwner();

  const businessType = text(formData, "businessType");
  if (!["BILLING", "ECOMMERCE", "BOTH"].includes(businessType)) {
    redirect("/dashboard/settings/business?error=Choose%20a%20valid%20business%20type.");
  }
  if (businessType !== "BILLING" && !organization.plan?.allowEcommerce) {
    redirect(
      "/dashboard/settings/business?error=Your%20plan%20does%20not%20include%20e-commerce.%20Change%20plan%20first.",
    );
  }

  const logoInput = text(formData, "logo");
  if (logoInput && !safeImageUrl(logoInput)) {
    redirect(
      "/dashboard/settings/business?error=Logo%20must%20be%20an%20https%20link%20or%20a%20path%20that%20starts%20with%20%2F.",
    );
  }

  await prisma.organization.update({
    where: { id: organization.id },
    data: {
      name: text(formData, "name") || organization.name,
      businessType,
      logo: safeImageUrl(logoInput),
      panNumber: text(formData, "panNumber") || null,
      vatRegistered: formData.get("vatRegistered") !== null,
      phone: text(formData, "phone") || null,
      address: text(formData, "address") || null,
      registrationNumber: text(formData, "registrationNumber") || null,
      vatNumber: text(formData, "vatNumber") || null,
      ecommerceListingNo: text(formData, "ecommerceListingNo") || null,
      grievanceContact: text(formData, "grievanceContact") || null,
    },
  });

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/settings/business");
}

export async function updateStorefront(formData: FormData) {
  const { organization } = await requireOwner();

  const values = {
    tagline: text(formData, "tagline") || null,
    about: text(formData, "about") || null,
    phone: text(formData, "phone") || null,
    address: text(formData, "address") || null,
    deliveryChargePaisa: nprToPaisa(text(formData, "deliveryCharge") || "0"),
    freeDeliveryAbovePaisa: optionalPaisa(text(formData, "freeDeliveryAbove")),
    codEnabled: formData.get("codEnabled") !== null,
    esewaEnabled: formData.get("esewaEnabled") !== null,
    khaltiEnabled: formData.get("khaltiEnabled") !== null,
    fonepayEnabled: formData.get("fonepayEnabled") !== null,
    isPublished: formData.get("isPublished") !== null,
  };

  await prisma.storefront.upsert({
    where: { businessId: organization.id },
    create: { businessId: organization.id, ...values },
    update: values,
  });

  revalidatePath("/dashboard/settings/storefront");
  revalidatePath(`/store/${organization.slug}`);
  redirect("/dashboard/settings/storefront");
}

export async function switchActiveBusiness(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const target = text(formData, "organizationId");
  if (!target || target === organization.id) redirect("/dashboard");

  const member = await prisma.member.findFirst({
    where: { organizationId: target, userId: session.user.id },
  });
  if (!member) redirect("/dashboard");

  await prisma.session.update({
    where: { id: session.session.id },
    data: { activeOrganizationId: target },
  });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}
