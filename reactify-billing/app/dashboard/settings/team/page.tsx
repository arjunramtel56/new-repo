import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { inviteMember, removeMember } from "@/actions/team";
import { formatDate } from "@/lib/datetime";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization, role } = await requireBusiness();
  const { error } = await searchParams;

  const [members, invitations] = await Promise.all([
    prisma.member.findMany({
      where: { organizationId: organization.id },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({
      where: { organizationId: organization.id, status: "pending" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const isOwner = role === "owner";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="text-sm text-muted-foreground">
          Owners manage the business. Staff bill and sell. Customers only see their own orders.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-0"
            >
              <div>
                <p className="font-medium">{member.user.name}</p>
                <p className="text-xs text-muted-foreground">{member.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="capitalize">
                  {member.role}
                </Badge>
                {isOwner && member.role !== "owner" ? (
                  <form action={removeMember}>
                    <input type="hidden" name="memberId" value={member.id} />
                    <Button type="submit" variant="ghost" size="sm">
                      Remove
                    </Button>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {isOwner ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add a person</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={inviteMember} className="grid gap-3 sm:grid-cols-5 sm:items-end">
              <div className="space-y-2 sm:col-span-3">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required placeholder="staff@example.com" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select name="role" defaultValue="staff">
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="customer">Customer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Add
              </Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">
              If the person has an account, they join at once. Otherwise you get an
              invite link below.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending invitations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium">{invitation.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {invitation.role} · expires {formatDate(invitation.expiresAt)}
                  </p>
                </div>
                <code className="rounded bg-muted px-2 py-1 text-xs">
                  /invite/{invitation.id}
                </code>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
