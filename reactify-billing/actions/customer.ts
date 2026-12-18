"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { assertWithinLimit } from "@/lib/rbac";
import { safeErrorMessage } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function createCustomer(formData: FormData) {
  const { organization } = await requireBusiness();
  const name = text(formData, "name");
  if (!name) go("/dashboard/customers", "Customer name is required.");

  const count = await prisma.customer.count({
    where: { businessId: organization.id },
  });
  try {
    assertWithinLimit(organization.plan, "maxCustomers", count, "customers");
  } catch (error) {
    go("/dashboard/customers", safeErrorMessage(error, "Could not save the customer."));
  }

  await prisma.customer.create({
    data: {
      businessId: organization.id,
      name,
      phone: text(formData, "phone") || null,
      email: text(formData, "email") || null,
      panNumber: text(formData, "panNumber") || null,
      address: text(formData, "address") || null,
    },
  });

  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers");
}

export async function updateCustomer(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const customer = await prisma.customer.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!customer) go("/dashboard/customers", "Customer not found.");

  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name: text(formData, "name") || customer.name,
      phone: text(formData, "phone") || null,
      email: text(formData, "email") || null,
      panNumber: text(formData, "panNumber") || null,
      address: text(formData, "address") || null,
    },
  });

  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers");
}
