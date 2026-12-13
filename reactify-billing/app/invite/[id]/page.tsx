import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/tenant";
import { acceptInvitation } from "@/actions/team";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invitation = await prisma.invitation.findUnique({
    where: { id },
    include: { organization: true },
  });
  const session = await getSession();

  if (!invitation) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Invitation not found</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/">Go home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  async function accept() {
    "use server";
    const result = await acceptInvitation(id);
    if ("ok" in result) redirect("/dashboard");
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Join {invitation.organization.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>
            You are invited as <strong className="capitalize">{invitation.role}</strong>{" "}
            for <span className="font-mono">{invitation.email}</span>.
          </p>
          {!session ? (
            <div className="space-y-2">
              <p className="text-muted-foreground">
                Log in or create an account with this email first.
              </p>
              <div className="flex gap-2">
                <Button asChild>
                  <Link href={`/login?next=/invite/${id}`}>Log in</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/register">Register</Link>
                </Button>
              </div>
            </div>
          ) : session.user.email.toLowerCase() !== invitation.email ? (
            <p className="text-destructive">
              You are logged in as {session.user.email}. Log in as {invitation.email}.
            </p>
          ) : (
            <form action={accept}>
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Accept invitation
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
