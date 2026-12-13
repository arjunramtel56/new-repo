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
  redirect(`/dashboard/expenses?error=${encodeURIComponent(error)}`);
}

export async function createExpense(formData: FormData) {
  const { organization, session } = await requireBusiness();
  const description = text(formData, "description");
  const amountPaisa = nprToPaisa(text(formData, "amount"));
  const vatPaisa = nprToPaisa(text(formData, "vat"));
  const category = text(formData, "category") || "GENERAL";
  const method = text(formData, "method") || "CASH";
  const dateText = text(formData, "spentAt");
  const spentAt = dateText ? new Date(dateText) : new Date();

  if (!description) go("Write what the expense was for.");
  if (amountPaisa <= 0) go("Amount must be more than zero.");
  if (Number.isNaN(spentAt.getTime())) go("Enter a valid date.");

  const allowed = ["CASH", "BANK", "ESEWA", "KHALTI", "FONEPAY", "CARD"];
  if (!allowed.includes(method)) go("Choose a valid payment method.");

  await prisma.expense.create({
    data: {
      businessId: organization.id,
      category,
      description,
      amountPaisa,
      vatPaisa,
      spentAt,
      method: method as "CASH" | "COD" | "ESEWA" | "KHALTI" | "FONEPAY" | "BANK" | "CARD",
      receiptUrl: text(formData, "receiptUrl") || null,
      createdById: session.user.id,
    },
  });

  revalidatePath("/dashboard/expenses");
  redirect("/dashboard/expenses");
}

export async function deleteExpense(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const expense = await prisma.expense.findFirst({
    where: { id, businessId: organization.id },
    select: { id: true },
  });
  if (!expense) go("Expense not found.");

  await prisma.expense.delete({ where: { id: expense.id } });
  revalidatePath("/dashboard/expenses");
}
