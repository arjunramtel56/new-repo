"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { requireSuperAdmin } from "@/lib/tenant";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function toJson(formData: FormData, key: string) {
  try {
    return JSON.parse(String(formData.get(key) ?? "null"));
  } catch {
    return null;
  }
}

export async function saveSiteSetting(formData: FormData) {
  await requireSuperAdmin();
  const key = text(formData, "key");
  if (!key) redirect("/admin/website/settings?error=Missing%20key.");

  let value: unknown;
  if (key === "hero") {
    value = {
      title: text(formData, "title"),
      subtitle: text(formData, "subtitle"),
      ctaLabel: text(formData, "ctaLabel"),
      ctaUrl: text(formData, "ctaUrl"),
    };
  } else {
    value = toJson(formData, "value");
    if (value === null) {
      redirect("/admin/website/settings?error=Value%20must%20be%20valid%20JSON.");
    }
  }

  const json = value as Prisma.InputJsonValue;
  await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value: json },
    update: { value: json },
  });

  revalidatePath("/");
  revalidatePath("/admin/website/settings");
  redirect("/admin/website/settings");
}

export async function saveBanner(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  const data = {
    title: text(formData, "title"),
    subtitle: text(formData, "subtitle") || null,
    imageUrl: text(formData, "imageUrl") || null,
    ctaLabel: text(formData, "ctaLabel") || null,
    ctaUrl: text(formData, "ctaUrl") || null,
    sortOrder: Number(text(formData, "sortOrder") || 0),
    isActive: formData.get("isActive") !== null,
  };
  if (!data.title) {
    redirect("/admin/website/banners?error=Title%20is%20required.");
  }

  if (id) {
    await prisma.banner.update({ where: { id }, data });
  } else {
    await prisma.banner.create({ data });
  }

  revalidatePath("/");
  revalidatePath("/admin/website/banners");
  redirect("/admin/website/banners");
}

export async function deleteBanner(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  await prisma.banner.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin/website/banners");
  redirect("/admin/website/banners");
}

export async function saveMenuItem(formData: FormData) {
  await requireSuperAdmin();
  const menuId = text(formData, "menuId");
  const label = text(formData, "label");
  const url = text(formData, "url");
  if (!menuId || !label || !url) {
    redirect("/admin/website/menus?error=Label%20and%20URL%20are%20required.");
  }

  await prisma.menuItem.create({
    data: {
      menuId,
      label,
      url,
      sortOrder: Number(text(formData, "sortOrder") || 0),
    },
  });
  revalidatePath("/", "layout");
  revalidatePath("/admin/website/menus");
  redirect("/admin/website/menus");
}

export async function deleteMenuItem(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (item) await prisma.menuItem.delete({ where: { id } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/website/menus");
  redirect("/admin/website/menus");
}

export async function savePage(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  const slug = text(formData, "slug")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-");
  const title = text(formData, "title");
  const body = text(formData, "body");

  if (!slug || !title) {
    redirect("/admin/website/pages?error=Slug%20and%20title%20are%20required.");
  }

  const data = {
    slug,
    title,
    body,
    seoTitle: text(formData, "seoTitle") || null,
    seoDescription: text(formData, "seoDescription") || null,
    isPublished: formData.get("isPublished") !== null,
  };

  if (id) {
    await prisma.page.update({ where: { id }, data });
  } else {
    const exists = await prisma.page.findUnique({ where: { slug } });
    if (exists) {
      redirect("/admin/website/pages/new?error=This%20slug%20is%20already%20used.");
    }
    await prisma.page.create({ data });
  }

  revalidatePath("/", "layout");
  revalidatePath(`/pages/${slug}`);
  revalidatePath("/admin/website/pages");
  redirect("/admin/website/pages");
}

export async function deletePage(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  await prisma.page.delete({ where: { id } });
  revalidatePath("/", "layout");
  revalidatePath("/admin/website/pages");
  redirect("/admin/website/pages");
}

export async function toggleSuspension(formData: FormData) {
  await requireSuperAdmin();
  const id = text(formData, "id");
  const organization = await prisma.organization.findUnique({ where: { id } });
  if (!organization) redirect("/admin/businesses");

  await prisma.organization.update({
    where: { id },
    data: { isSuspended: !organization.isSuspended },
  });
  revalidatePath("/admin/businesses");
  redirect("/admin/businesses");
}
