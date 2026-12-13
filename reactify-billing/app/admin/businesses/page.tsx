import { prisma } from "@/lib/db";
import { toggleSuspension } from "@/actions/cms";
import { setBusinessPlan } from "@/actions/plan";
import { formatDate } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminBusinessesPage() {
  const [businesses, plans] = await Promise.all([
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        plan: true,
        _count: { select: { members: true, products: true, invoices: true } },
      },
    }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Businesses</h1>
        <p className="text-sm text-muted-foreground">
          Each business sees only its own data. Suspending blocks its workspace.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Business</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>VAT</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Invoices</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {businesses.map((organization) => (
                <TableRow key={organization.id}>
                  <TableCell>
                    <p className="font-medium">{organization.name}</p>
                    <p className="text-xs text-muted-foreground">{organization.slug}</p>
                  </TableCell>
                  <TableCell>{organization.plan?.name ?? "—"}</TableCell>
                  <TableCell>{organization.businessType}</TableCell>
                  <TableCell>{organization.vatRegistered ? "Yes" : "No"}</TableCell>
                  <TableCell>{organization._count.members}</TableCell>
                  <TableCell>{organization._count.products}</TableCell>
                  <TableCell>{organization._count.invoices}</TableCell>
                  <TableCell>{formatDate(organization.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <form action={setBusinessPlan} className="flex items-center gap-2">
                        <input type="hidden" name="businessId" value={organization.id} />
                        <select
                          name="planId"
                          defaultValue={organization.plan?.id ?? ""}
                          className="h-8 rounded-md border bg-transparent px-2 text-sm"
                        >
                          {plans.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                              {plan.name}
                            </option>
                          ))}
                        </select>
                        <Button type="submit" variant="outline" size="sm">
                          Set plan
                        </Button>
                      </form>
                      <Badge variant={organization.isSuspended ? "destructive" : "secondary"}>
                        {organization.isSuspended ? "Suspended" : "Active"}
                      </Badge>
                      <form action={toggleSuspension}>
                        <input type="hidden" name="id" value={organization.id} />
                        <Button type="submit" variant="outline" size="sm">
                          {organization.isSuspended ? "Restore" : "Suspend"}
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
