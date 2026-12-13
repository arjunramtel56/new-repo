import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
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

export default async function AdminPlansPage() {
  const plans = await prisma.plan.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { organizations: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plans</h1>
          <p className="text-sm text-muted-foreground">
            Price and limits are stored in the database and enforced on the server.
          </p>
        </div>
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href="/admin/plans/new">New plan</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Invoices / mo</TableHead>
                <TableHead>Billing</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Businesses</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell>
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-xs text-muted-foreground">{plan.slug}</p>
                  </TableCell>
                  <TableCell>{formatPaisa(plan.pricePaisa)}</TableCell>
                  <TableCell>{plan.maxStaff}</TableCell>
                  <TableCell>{plan.maxProducts}</TableCell>
                  <TableCell>{plan.maxInvoicesPerMonth}</TableCell>
                  <TableCell>{plan.allowBilling ? "Yes" : "No"}</TableCell>
                  <TableCell>{plan.allowEcommerce ? "Yes" : "No"}</TableCell>
                  <TableCell>{plan._count.organizations}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {plan.isActive ? (
                        <Badge variant="secondary">Active</Badge>
                      ) : (
                        <Badge variant="outline">Hidden</Badge>
                      )}
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/admin/plans/${plan.id}`}>Edit</Link>
                      </Button>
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
