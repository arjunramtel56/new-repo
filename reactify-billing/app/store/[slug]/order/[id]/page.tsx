import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPaisa } from "@/lib/money";
import { formatDateTime } from "@/lib/datetime";
import { requestOrderReturn } from "@/actions/store-return";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const dynamic = "force-dynamic";

export default async function StoreOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ error?: string; returned?: string }>;
}) {
  const { slug, id } = await params;
  const { error, returned } = await searchParams;

  const organization = await prisma.organization.findUnique({ where: { slug } });
  if (!organization) notFound();

  const order = await prisma.order.findFirst({
    where: { id, businessId: organization.id },
    include: { items: true, payments: true, returns: true },
  });
  if (!order) notFound();

  const payment = order.payments[0];
  const returnRequest = order.returns[0];
  const canAskReturn =
    !returnRequest && ["SHIPPED", "COMPLETED"].includes(order.status);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Thank you!</h1>
        <p className="text-sm text-muted-foreground">
          Order {order.number} · {formatDateTime(order.createdAt)}
        </p>
      </div>

      {error ? (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
      ) : null}
      {returned ? (
        <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          Your return request is sent. The shop will contact you.
        </p>
      ) : null}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Order details</CardTitle>
          <div className="flex gap-2">
            <Badge variant="secondary">{order.status}</Badge>
            <Badge variant="outline">{payment?.status ?? "PENDING"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.name} × {Number(item.quantity)}
              </span>
              <span>{formatPaisa(item.lineTotalPaisa)}</span>
            </div>
          ))}
          {order.discountPaisa > 0 ? (
            <div className="flex justify-between border-t pt-3 text-sm">
              <span className="text-muted-foreground">Discount</span>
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
          <div className="flex justify-between border-t pt-3 font-semibold">
            <span>Total</span>
            <span>{formatPaisa(order.totalPaisa)}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Payment: {order.paymentMethod}
            {payment?.reference ? ` · ${payment.reference}` : ""}
          </p>
          <div className="text-sm text-muted-foreground">
            <p>{order.shipName}</p>
            <p>{order.shipPhone}</p>
            <p>{order.shipAddress}</p>
          </div>
        </CardContent>
      </Card>

      {order.paymentMethod === "ESEWA" && payment?.status !== "PAID" ? (
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href={`/api/payments/esewa/initiate?orderId=${order.id}`}>
            Pay with eSewa
          </Link>
        </Button>
      ) : null}
      {order.paymentMethod === "KHALTI" && payment?.status !== "PAID" ? (
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href={`/api/payments/khalti/initiate?orderId=${order.id}`}>
            Pay with Khalti
          </Link>
        </Button>
      ) : null}

      {returnRequest ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Return {returnRequest.number}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Status</span>
              <Badge variant="outline">{returnRequest.status}</Badge>
            </div>
            <p className="text-muted-foreground">Reason: {returnRequest.reason}</p>
            <p className="text-muted-foreground">
              Refund: {formatPaisa(returnRequest.refundPaisa)}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {canAskReturn ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ask for a return</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={requestOrderReturn} className="space-y-3">
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="orderId" value={order.id} />
              <div className="space-y-2">
                <Label htmlFor="phone">Phone number on this order</Label>
                <Input id="phone" name="phone" required placeholder="9800000000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Why do you want to return the goods?</Label>
                <Textarea id="reason" name="reason" required rows={3} />
              </div>
              <Button type="submit" variant="outline">
                Send return request
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Button asChild variant="outline">
        <Link href={`/store/${slug}`}>Continue shopping</Link>
      </Button>
    </div>
  );
}
