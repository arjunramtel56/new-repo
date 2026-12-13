"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function go(error: string): never {
  redirect(`/dashboard/reviews?error=${encodeURIComponent(error)}`);
}

export async function setReviewApproval(formData: FormData) {
  const { organization } = await requireBusiness();
  const id = text(formData, "id");
  const approve = text(formData, "approve") === "1";

  const review = await prisma.review.findFirst({
    where: { id, businessId: organization.id },
    select: { id: true },
  });
  if (!review) go("Review not found.");

  await prisma.review.update({
    where: { id: review.id },
    data: { isApproved: approve },
  });
  revalidatePath("/dashboard/reviews");
}
