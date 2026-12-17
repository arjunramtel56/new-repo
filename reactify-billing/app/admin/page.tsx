import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { formatDate } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const [businesses, users, plans, invoices, recent] = await Promise.all([
    prisma.organization.count(),
    prisma.user.count(),
    prisma.plan.count({ where: { isActive: true } }),
    prisma.invoice.aggregate({
      where: { status: { notIn: ["DRAFT", "CANCELLED"] } },
      _sum: { totalPaisa: true },
      _count: true,
    }),
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { plan: true, _count: { select: { members: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Super Admin</h1>
        <p className="text-sm text-muted-foreground">
          Every business, plan and website section.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Businesses", value: businesses },
          { label: "Users", value: users },
          { label: "Active plans", value: plans },
          { label: "Invoiced", value: formatPaisa(invoices._sum.totalPaisa ?? 0) },
        ].map((item) => (
          <Card key={item.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href="/admin/plans/new">New plan</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/website/settings">Edit landing page</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/website/pages/new">New page</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New businesses</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((organization) => (
                <TableRow key={organization.id}>
                  <TableCell>
                    <p className="font-medium">{organization.name}</p>
                    <p className="text-xs text-muted-foreground">{organization.slug}</p>
                  </TableCell>
                  <TableCell>{organization.plan?.name ?? "—"}</TableCell>
                  <TableCell>{organization.businessType}</TableCell>
                  <TableCell>{organization._count.members}</TableCell>
                  <TableCell>{formatDate(organization.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
