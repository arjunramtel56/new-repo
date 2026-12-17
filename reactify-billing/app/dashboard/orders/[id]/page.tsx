import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { formatPaisa } from "@/lib/money";
import { formatDateTime } from "@/lib/datetime";
import { markCodPaid, updateOrderStatus } from "@/actions/order";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const { error } = await searchParams;

  const order = await prisma.order.findFirst({
    where: { id, businessId: organization.id },
    include: { items: true, payments: true, customer: true },
  });
  if (!order) notFound();

  const payment = order.payments[0];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{order.number}</h1>
            <Badge variant="outline">{order.status}</Badge>
            <Badge variant={payment?.status === "PAID" ? "secondary" : "outline"}>
              {payment?.status ?? "PENDING"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(order.createdAt)} · {order.paymentMethod}
          </p>
        </div>
        <Button asChild variant="ghost">
          <Link href="/dashboard/orders">Back</Link>
        </Button>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Deliver to</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="font-medium">{order.shipName}</p>
          <p>{order.shipPhone}</p>
          <p className="text-muted-foreground">{order.shipAddress}</p>
          {order.notes ? <p className="text-muted-foreground">Note: {order.notes}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between border-b pb-2">
              <span>
                {item.name} × {Number(item.quantity)}
              </span>
              <span>{formatPaisa(item.lineTotalPaisa)}</span>
            </div>
          ))}
          {order.discountPaisa > 0 ? (
            <div className="flex justify-between pt-2 text-sm">
              <span className="text-muted-foreground">Coupon discount</span>
              <span>- {formatPaisa(order.discountPaisa)}</span>
            </div>
          ) : null}
          {order.shippingPaisa > 0 ? (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span>{formatPaisa(order.shippingPaisa)}</span>
            </div>
          ) : null}
          {order.vatDiscountPaisa > 0 ? (
            <div className="flex justify-between text-sm text-emerald-700">
              <span>Digital payment VAT discount (10%)</span>
              <span>- {formatPaisa(order.vatDiscountPaisa)}</span>
            </div>
          ) : null}
          <div className="flex justify-between pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{formatPaisa(order.totalPaisa)}</span>
          </div>
          {order.vatPaisa > 0 ? (
            <p className="text-xs text-muted-foreground">
              VAT included: {formatPaisa(order.vatPaisa)}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Update order</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form action={updateOrderStatus} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={order.id} />
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Status</p>
              <Select name="status" defaultValue={order.status}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "COMPLETED", "CANCELLED"].map(
                    (status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" variant="outline">
              Save status
            </Button>
          </form>

          {payment && payment.status !== "PAID" ? (
            <form action={markCodPaid}>
              <input type="hidden" name="orderId" value={order.id} />
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Mark payment as received
              </Button>
            </form>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Cancelling an order puts the items back in stock.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
