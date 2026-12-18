"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwner, requireUser } from "@/lib/tenant";
import { assertWithinLimit } from "@/lib/rbac";
import { safeErrorMessage } from "@/lib/errors";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function inviteMember(formData: FormData) {
  const { organization, session } = await requireOwner();
  const email = text(formData, "email").toLowerCase();
  const role = text(formData, "role") === "customer" ? "customer" : "staff";

  if (!email.includes("@")) {
    redirect("/dashboard/settings/team?error=Enter%20a%20valid%20email.");
  }

  // The owner is not a staff seat, so a 5 staff plan allows 5 invites.
  const staffCount = await prisma.member.count({
    where: { organizationId: organization.id, role: "staff" },
  });
  try {
    assertWithinLimit(organization.plan, "maxStaff", staffCount, "staff");
  } catch (error) {
    redirect(
      `/dashboard/settings/team?error=${encodeURIComponent(safeErrorMessage(error, "Could not invite this member."))}`,
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const already = await prisma.member.findFirst({
      where: { organizationId: organization.id, userId: user.id },
    });
    if (already) {
      redirect("/dashboard/settings/team?error=This%20user%20is%20already%20in%20the%20team.");
    }
    await prisma.member.create({
      data: {
        id: crypto.randomUUID(),
        organizationId: organization.id,
        userId: user.id,
        role,
      },
    });
  } else {
    await prisma.invitation.create({
      data: {
        id: crypto.randomUUID(),
        organizationId: organization.id,
        email,
        role,
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        inviterId: session.user.id,
      },
    });
  }

  revalidatePath("/dashboard/settings/team");
  redirect("/dashboard/settings/team");
}

export async function removeMember(formData: FormData) {
  const { organization, session } = await requireOwner();
  const memberId = text(formData, "memberId");
  const member = await prisma.member.findFirst({
    where: { id: memberId, organizationId: organization.id },
  });
  if (!member) redirect("/dashboard/settings/team?error=Member%20not%20found.");
  if (member.role === "owner" || member.userId === session.user.id) {
    redirect("/dashboard/settings/team?error=You%20cannot%20remove%20the%20owner.");
  }

  await prisma.member.delete({ where: { id: member.id } });
  revalidatePath("/dashboard/settings/team");
  redirect("/dashboard/settings/team");
}

export async function acceptInvitation(invitationId: string) {
  const session = await requireUser();
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    include: { organization: { include: { plan: true } } },
  });
  if (!invitation) return { error: "Invitation not found." } as const;
  if (invitation.status !== "pending") return { error: "This invitation is used." } as const;
  if (invitation.expiresAt < new Date()) return { error: "This invitation expired." } as const;
  if (invitation.email !== session.user.email.toLowerCase()) {
    return { error: `Log in as ${invitation.email} to accept.` } as const;
  }

  const alreadyMember = await prisma.member.findFirst({
    where: { organizationId: invitation.organizationId, userId: session.user.id },
    select: { id: true },
  });
  if (alreadyMember) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "accepted" },
    });
    await prisma.session.update({
      where: { id: session.session.id },
      data: { activeOrganizationId: invitation.organizationId },
    });
    return { ok: true } as const;
  }

  if (invitation.role === "staff") {
    const staffCount = await prisma.member.count({
      where: { organizationId: invitation.organizationId, role: "staff" },
    });
    try {
      assertWithinLimit(invitation.organization.plan, "maxStaff", staffCount, "staff");
    } catch (error) {
      return { error: safeErrorMessage(error, "Could not accept the invitation.") } as const;
    }
  }

  await prisma.$transaction([
    prisma.member.create({
      data: {
        id: crypto.randomUUID(),
        organizationId: invitation.organizationId,
        userId: session.user.id,
        role: invitation.role,
      },
    }),
    prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "accepted" },
    }),
    prisma.session.update({
      where: { id: session.session.id },
      data: { activeOrganizationId: invitation.organizationId },
    }),
  ]);

  return { ok: true } as const;
}
