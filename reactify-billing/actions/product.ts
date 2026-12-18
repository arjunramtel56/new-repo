"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nprToPaisa } from "@/lib/money";
import { requireBusiness } from "@/lib/tenant";
import { assertWithinLimit } from "@/lib/rbac";
import { safeErrorMessage } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

// A category from the form must belong to this business.
async function categoryFor(formData: FormData, businessId: string) {
  const id = text(formData, "categoryId");
  if (!id) return null;
  const category = await prisma.category.findFirst({
    where: { id, businessId },
    select: { id: true },
  });
  return category?.id ?? null;
}

export async function createProduct(formData: FormData) {
  const { organization } = await requireBusiness();
  const name = text(formData, "name");
  const sku = text(formData, "sku");
  const pricePaisa = nprToPaisa(text(formData, "price"));

  if (!name || !sku) go("/dashboard/products", "Name and SKU are required.");
  if (pricePaisa <= 0) go("/dashboard/products", "Price must be more than zero.");

  const count = await prisma.product.count({
    where: { businessId: organization.id },
  });
  try {
    assertWithinLimit(organization.plan, "maxProducts", count, "products");
  } catch (error) {
    go("/dashboard/products", safeErrorMessage(error, "Could not save the product."));
  }

  const exists = await prisma.product.findUnique({
    where: { businessId_sku: { businessId: organization.id, sku } },
  });
  if (exists) go("/dashboard/products", "This SKU already exists.");

  const openingStock = Number(text(formData, "stock") || 0);
  const categoryId = await categoryFor(formData, organization.id);

  await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        businessId: organization.id,
        name,
        sku,
        categoryId,
        imageUrl: text(formData, "imageUrl") || null,
        warrantyInfo: text(formData, "warrantyInfo") || null,
        returnPolicy: text(formData, "returnPolicy") || null,
        pricePaisa,
        costPaisa: nprToPaisa(text(formData, "cost")) || null,
        stockQty: openingStock,
        lowStockAt: Number(text(formData, "lowStock") || 5),
        description: text(formData, "description") || null,
        trackStock: formData.get("trackStock") !== null,
      },
    });

    if (openingStock > 0) {
      await tx.stockMovement.create({
        data: {
          businessId: organization.id,
          productId: product.id,
          type: "ADJUSTMENT",
          qtyDelta: openingStock,
          note: "Opening stock",
        },
      });
    }
  });

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}

export async function updateProduct(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const product = await prisma.product.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!product) go("/dashboard/products", "Product not found.");

  await prisma.product.update({
    where: { id: product.id },
    data: {
      name: text(formData, "name") || product.name,
      categoryId: await categoryFor(formData, organization.id),
      imageUrl: text(formData, "imageUrl") || null,
      warrantyInfo: text(formData, "warrantyInfo") || null,
      returnPolicy: text(formData, "returnPolicy") || null,
      pricePaisa: nprToPaisa(text(formData, "price")) || product.pricePaisa,
      costPaisa: nprToPaisa(text(formData, "cost")) || null,
      lowStockAt: Number(text(formData, "lowStock") || 5),
      description: text(formData, "description") || null,
      isActive: formData.get("isActive") !== null,
    },
  });

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}

export async function toggleProduct(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const product = await prisma.product.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!product) go("/dashboard/products", "Product not found.");

  await prisma.product.update({
    where: { id: product.id },
    data: { isActive: !product.isActive },
  });
  revalidatePath("/dashboard/products");
}

export async function adjustStock(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const delta = Number(text(formData, "delta"));
  const note = text(formData, "note");
  const product = await prisma.product.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!product) go("/dashboard/stock", "Product not found.");
  if (!Number.isFinite(delta) || delta === 0) {
    go("/dashboard/stock", "Enter a quantity to add or remove.");
  }
  if (!note) go("/dashboard/stock", "Write a reason for the adjustment.");

  const next = Number(product.stockQty) + delta;
  if (next < 0) go("/dashboard/stock", "Stock cannot be negative.");

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: product.id },
      data: { stockQty: next },
    });
    await tx.stockMovement.create({
      data: {
        businessId: organization.id,
        productId: product.id,
        type: "ADJUSTMENT",
        qtyDelta: delta,
        note: note.slice(0, 300),
      },
    });
  });
  revalidatePath("/dashboard/stock");
  revalidatePath("/dashboard/stock/movements");
  revalidatePath("/dashboard/products");
}
