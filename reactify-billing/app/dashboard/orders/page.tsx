import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDateTime } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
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

export default async function OrdersPage() {
  const { organization } = await requireBusiness();

  const orders = await prisma.order.findMany({
    where: { businessId: organization.id },
    orderBy: { createdAt: "desc" },
    include: { payments: true, items: true },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">
          Storefront orders for {organization.name}.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {orders.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              No online orders yet. Share your store link.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const payment = order.payments[0];
                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="font-medium hover:underline"
                        >
                          {order.number}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <p>{order.shipName}</p>
                        <p className="text-xs text-muted-foreground">{order.shipPhone}</p>
                      </TableCell>
                      <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell>{order.items.length}</TableCell>
                      <TableCell>
                        <p className="text-xs">{order.paymentMethod}</p>
                        <Badge variant={payment?.status === "PAID" ? "secondary" : "outline"}>
                          {payment?.status ?? "PENDING"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{order.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPaisa(order.totalPaisa)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
