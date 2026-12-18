"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { assertWithinLimit } from "@/lib/rbac";
import { safeErrorMessage, UserError } from "@/lib/errors";
import {
  customerColumnError,
  parseCustomerRows,
  parseProductRows,
  productColumnError,
} from "@/lib/import-sheets";

const MAX_ROWS = 5000;
const MAX_BYTES = 5 * 1024 * 1024;

function back(error: string): never {
  redirect(`/dashboard/import?error=${encodeURIComponent(error)}`);
}

function errorSummary(errors: string[]) {
  const shown = errors.slice(0, 4).join(" ");
  const rest = errors.length > 4 ? ` And ${errors.length - 4} more.` : "";
  return `Nothing was imported. Fix these rows and try again: ${shown}${rest}`;
}

async function readSheet(formData: FormData) {
  const value = formData.get("file");
  if (!value || typeof value === "string") throw new UserError("Choose an Excel file first.");
  const file = value as File;
  if (file.size === 0) throw new UserError("Choose an Excel file first.");
  if (file.size > MAX_BYTES) throw new UserError("The file is too large. Keep it under 5 MB.");

  let rows: Record<string, unknown>[];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const book = XLSX.read(buffer, { type: "buffer" });
    const sheet = book.Sheets[book.SheetNames[0]];
    if (!sheet) throw new UserError("empty");
    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  } catch {
    throw new UserError("Could not read the file. Use an .xlsx, .xls or .csv file.");
  }
  if (rows.length === 0) throw new UserError("The first sheet has no data rows.");
  if (rows.length > MAX_ROWS) {
    throw new UserError(`The sheet has too many rows. Keep it under ${MAX_ROWS}.`);
  }
  return rows;
}

function hasColumn(rows: Record<string, unknown>[], columns: string[]) {
  if (rows.length === 0) return false;
  const keys = new Set(Object.keys(rows[0]).map((key) => key.toLowerCase().replace(/[^a-z0-9]/g, "")));
  return columns.some((column) => keys.has(column));
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function runProductImport(
  organization: { id: string; slug: string; plan: Parameters<typeof assertWithinLimit>[0] },
  formData: FormData,
) {
  const rawRows = await readSheet(formData);
  if (!hasColumn(rawRows, ["name", "product", "productname", "item", "itemname"])) {
    throw new UserError(productColumnError());
  }

  const [existingProducts, existingCategories] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: organization.id },
      select: { sku: true },
    }),
    prisma.category.findMany({
      where: { businessId: organization.id },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const existingSkus = new Set(existingProducts.map((product) => product.sku));
  const parsed = parseProductRows(rawRows, existingSkus);
  if (parsed.errors.length > 0) throw new UserError(errorSummary(parsed.errors));
  if (parsed.rows.length === 0) {
    return { imported: 0, skipped: parsed.skipped };
  }

  // assertWithinLimit checks the count before the next row is added.
  assertWithinLimit(
    organization.plan,
    "maxProducts",
    existingProducts.length + parsed.rows.length - 1,
    "products",
  );

  const categoryByName = new Map<string, string>();
  const usedSlugs = new Set<string>();
  for (const category of existingCategories) {
    categoryByName.set(category.name.toLowerCase(), category.id);
    usedSlugs.add(category.slug);
  }

  await prisma.$transaction(async (tx) => {
    for (const item of parsed.rows) {
      let categoryId: string | null = null;
      if (item.categoryName) {
        const key = item.categoryName.toLowerCase();
        categoryId = categoryByName.get(key) ?? null;
        if (!categoryId) {
          const base = slugify(item.categoryName) || "category";
          let slug = base;
          let suffix = 2;
          while (usedSlugs.has(slug)) {
            slug = `${base}-${suffix}`;
            suffix += 1;
          }
          usedSlugs.add(slug);
          const created = await tx.category.create({
            data: { businessId: organization.id, name: item.categoryName, slug },
            select: { id: true },
          });
          categoryId = created.id;
          categoryByName.set(key, created.id);
        }
      }

      const product = await tx.product.create({
        data: {
          businessId: organization.id,
          categoryId,
          name: item.name,
          sku: item.sku,
          description: item.description,
          pricePaisa: item.pricePaisa,
          costPaisa: item.costPaisa,
          stockQty: item.stock,
          lowStockAt: item.lowStockAt,
          trackStock: true,
        },
        select: { id: true },
      });

      if (item.stock > 0) {
        await tx.stockMovement.create({
          data: {
            businessId: organization.id,
            productId: product.id,
            type: "ADJUSTMENT",
            qtyDelta: item.stock,
            note: "Opening stock",
          },
        });
      }
    }
  });

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/stock");
  revalidatePath("/dashboard/stock/movements");
  return { imported: parsed.rows.length, skipped: parsed.skipped };
}

async function runCustomerImport(
  organization: { id: string; plan: Parameters<typeof assertWithinLimit>[0] },
  formData: FormData,
) {
  const rawRows = await readSheet(formData);
  if (!hasColumn(rawRows, ["name", "customer", "customername"])) {
    throw new UserError(customerColumnError());
  }

  const existingCustomers = await prisma.customer.findMany({
    where: { businessId: organization.id },
    select: { name: true, phone: true },
  });
  const existingPhones = new Set(
    existingCustomers.map((customer) => customer.phone?.trim()).filter(Boolean) as string[],
  );
  const existingNames = new Set(
    existingCustomers.map((customer) => customer.name.trim().toLowerCase()),
  );

  const parsed = parseCustomerRows(rawRows, existingPhones, existingNames);
  if (parsed.errors.length > 0) throw new UserError(errorSummary(parsed.errors));
  if (parsed.rows.length === 0) {
    return { imported: 0, skipped: parsed.skipped };
  }

  assertWithinLimit(
    organization.plan,
    "maxCustomers",
    existingCustomers.length + parsed.rows.length - 1,
    "customers",
  );

  await prisma.customer.createMany({
    data: parsed.rows.map((item) => ({
      businessId: organization.id,
      name: item.name,
      phone: item.phone,
      email: item.email,
      panNumber: item.panNumber,
      address: item.address,
    })),
  });

  revalidatePath("/dashboard/customers");
  return { imported: parsed.rows.length, skipped: parsed.skipped };
}

export async function importProducts(formData: FormData) {
  const { organization } = await requireBusiness();
  let result: { imported: number; skipped: number };
  try {
    result = await runProductImport(organization, formData);
  } catch (error) {
    back(safeErrorMessage(error, "Could not import products."));
  }
  redirect(`/dashboard/import?type=products&imported=${result.imported}&skipped=${result.skipped}`);
}

export async function importCustomers(formData: FormData) {
  const { organization } = await requireBusiness();
  let result: { imported: number; skipped: number };
  try {
    result = await runCustomerImport(organization, formData);
  } catch (error) {
    back(safeErrorMessage(error, "Could not import customers."));
  }
  redirect(`/dashboard/import?type=customers&imported=${result.imported}&skipped=${result.skipped}`);
}
