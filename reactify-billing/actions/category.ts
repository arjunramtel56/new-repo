"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(error: string): never {
  redirect(`/dashboard/categories?error=${encodeURIComponent(error)}`);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function createCategory(formData: FormData) {
  const { organization } = await requireBusiness();
  const name = text(formData, "name");
  if (!name) go("Write a category name.");

  const slug = slugify(name);
  if (!slug) go("Use letters or numbers in the category name.");

  const exists = await prisma.category.findUnique({
    where: { businessId_slug: { businessId: organization.id, slug } },
  });
  if (exists) go("This category already exists.");

  await prisma.category.create({
    data: {
      businessId: organization.id,
      name,
      slug,
      imageUrl: text(formData, "imageUrl") || null,
      sortOrder: Number(text(formData, "sortOrder") || 0),
    },
  });

  revalidatePath("/dashboard/categories");
  redirect("/dashboard/categories");
}

export async function updateCategory(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const category = await prisma.category.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!category) go("Category not found.");
  if (!name) go("Write a category name.");

  await prisma.category.update({
    where: { id: category.id },
    data: {
      name,
      imageUrl: text(formData, "imageUrl") || null,
      sortOrder: Number(text(formData, "sortOrder") || 0),
      isActive: formData.get("isActive") !== null,
    },
  });

  revalidatePath("/dashboard/categories");
  revalidatePath("/dashboard/products");
  redirect("/dashboard/categories");
}

// Products keep their place. The category link is cleared first.
export async function deleteCategory(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const category = await prisma.category.findFirst({
    where: { id, businessId: organization.id },
    include: { _count: { select: { products: true } } },
  });
  if (!category) go("Category not found.");

  await prisma.category.delete({ where: { id: category.id } });

  revalidatePath("/dashboard/categories");
  revalidatePath("/dashboard/products");
}
