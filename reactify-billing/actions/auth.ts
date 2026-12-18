"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit, waitText } from "@/lib/rate-limit";

export type AuthResult = { error?: string };

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "business"
  );
}

async function uniqueSlug(base: string) {
  let slug = base;
  for (let i = 0; i < 20; i++) {
    const exists = await prisma.organization.findUnique({ where: { slug } });
    if (!exists) return slug;
    slug = `${base}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${base}-${Date.now()}`;
}

export async function registerBusiness(formData: FormData): Promise<AuthResult> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const businessName = String(formData.get("businessName") ?? "").trim();
  const businessType = String(formData.get("businessType") ?? "BOTH");
  const vatRegistered = formData.get("vatRegistered") === "on";
  const panNumber = String(formData.get("panNumber") ?? "").trim() || null;

  if (!name || !email || !password || !businessName) {
    return { error: "All fields are required." };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const ipLimit = await rateLimit(`register:ip:${await clientIp()}`, 5, 60 * 60 * 1000);
  if (!ipLimit.ok) {
    return { error: `Too many sign-ups from this network. ${waitText(ipLimit.retryAfterSeconds)}` };
  }
  if (!["BILLING", "ECOMMERCE", "BOTH"].includes(businessType)) {
    return { error: "Choose a valid business type." };
  }

  const requestHeaders = await headers();
  let userId: string;
  try {
    const result = await auth.api.signUpEmail({
      body: { name, email, password },
      headers: requestHeaders,
    });
    userId = result.user.id;
  } catch {
    return { error: "This email cannot be used. Try another email or log in." };
  }

  const freePlan = await prisma.plan.findFirst({
    where: { pricePaisa: 0, isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const organization = await prisma.organization.create({
    data: {
      id: crypto.randomUUID(),
      name: businessName,
      slug: await uniqueSlug(slugify(businessName)),
      businessType,
      vatRegistered,
      panNumber,
      planId: freePlan?.id ?? null,
      planStartedAt: new Date(),
      members: {
        create: {
          id: crypto.randomUUID(),
          userId,
          role: "owner",
        },
      },
      storefront: {
        create: {
          id: crypto.randomUUID(),
          tagline: `Welcome to ${businessName}`,
          isPublished: businessType !== "BILLING",
        },
      },
    },
  });

  await prisma.session.updateMany({
    where: { userId },
    data: { activeOrganizationId: organization.id },
  });

  redirect("/dashboard");
}

export async function login(formData: FormData): Promise<AuthResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  // Slow down password guessing per network and per email+network. A stranger
  // on another network cannot lock a known email address.
  const ip = await clientIp();
  const checks = await Promise.all([
    rateLimit(`login:ip:${ip}`, 20, 10 * 60 * 1000),
    rateLimit(`login:email:${email}:ip:${ip}`, 5, 10 * 60 * 1000),
  ]);
  const blocked = checks.find((check) => !check.ok);
  if (blocked && !blocked.ok) {
    return { error: `Too many login attempts. ${waitText(blocked.retryAfterSeconds)}` };
  }

  try {
    await auth.api.signInEmail({
      body: { email, password },
      headers: await headers(),
    });
  } catch {
    return { error: "Wrong email or password." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.role === "super_admin") redirect("/admin");
  // Only a path on this site is allowed, never //another-site.com.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  redirect(safeNext);
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  revalidatePath("/", "layout");
  redirect("/login");
}
