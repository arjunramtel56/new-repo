import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import { prisma } from "./db";
import type { Prisma } from "./generated/prisma/client";

type OrganizationWithPlan = Prisma.OrganizationGetPayload<{ include: { plan: true } }>;

export type BusinessContext = {
  session: NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;
  member: { id: string; role: string };
  organization: OrganizationWithPlan;
  role: "owner" | "staff";
};

export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}

export async function requireSuperAdmin() {
  const session = await requireUser();
  if (session.user.role !== "super_admin") throw new Error("FORBIDDEN");
  return session;
}

export const getBusinessContext = cache(async (): Promise<BusinessContext | null> => {
  const session = await getSession();
  if (!session) return null;

  let organizationId = session.session.activeOrganizationId;

  const memberships = await prisma.member.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "asc" },
    select: { organizationId: true, role: true, id: true },
  });
  if (memberships.length === 0) return null;

  if (!organizationId || !memberships.some((m) => m.organizationId === organizationId)) {
    organizationId = memberships[0].organizationId;
    await prisma.session.update({
      where: { id: session.session.id },
      data: { activeOrganizationId: organizationId },
    });
  }

  const member = memberships.find((m) => m.organizationId === organizationId)!;
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { plan: true },
  });
  if (!organization || organization.isSuspended) return null;

  return {
    session,
    member: { id: member.id, role: member.role },
    organization,
    role: member.role === "owner" ? "owner" : "staff",
  };
});

export async function requireBusiness(): Promise<BusinessContext> {
  const context = await getBusinessContext();
  if (!context) throw new Error("NO_BUSINESS");
  return context;
}

export async function requireOwner(): Promise<BusinessContext> {
  const context = await requireBusiness();
  if (context.role !== "owner") throw new Error("FORBIDDEN");
  return context;
}

export async function switchBusiness(organizationId: string) {
  const session = await requireUser();
  const member = await prisma.member.findFirst({
    where: { organizationId, userId: session.user.id },
    select: { id: true },
  });
  if (!member) throw new Error("FORBIDDEN");
  await prisma.session.update({
    where: { id: session.session.id },
    data: { activeOrganizationId: organizationId },
  });
}
