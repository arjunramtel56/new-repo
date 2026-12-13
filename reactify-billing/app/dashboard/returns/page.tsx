import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { createReturn, setReturnStatus } from "@/actions/return";
import { formatPaisa } from "@/lib/money";
import { formatDateTime } from "@/lib/datetime";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

const NEXT_STEPS: Record<string, { label: string; status: string }[]> = {
  REQUESTED: [
    { label: "Approve", status: "APPROVED" },
    { label: "Reject", status: "REJECTED" },
  ],
  APPROVED: [
    { label: "Goods received", status: "RECEIVED" },
    { label: "Reject", status: "REJECTED" },
  ],
  RECEIVED: [{ label: "Mark refunded", status: "REFUNDED" }],
};

export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const [returns, products, orders] = await Promise.all([
    prisma.returnRequest.findMany({
      where: { businessId: organization.id },
      orderBy: { createdAt: "desc" },
      include: { items: true, customer: { select: { name: true } }, order: true },
      take: 100,
    }),
    prisma.product.findMany({
      where: { businessId: organization.id, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sku: true },
    }),
    prisma.order.findMany({
      where: { businessId: organization.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, number: true },
      take: 50,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Returns</h1>
        <p className="text-sm text-muted-foreground">
          Goods that came back. Mark them received to put stock back, then mark the refund.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log a return</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createReturn} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer name</Label>
              <Input id="customerName" name="customerName" placeholder="Sita Sharma" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="orderId">Order (optional)</Label>
              <Select name="orderId">
                <SelectTrigger id="orderId" className="w-full">
                  <SelectValue placeholder="No order" />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="productId">Product</Label>
              <Select name="productId">
                <SelectTrigger id="productId" className="w-full">
                  <SelectValue placeholder="Choose a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} · {product.sku}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input id="quantity" name="quantity" type="number" step="0.001" defaultValue="1" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="refund">Refund (NPR)</Label>
              <Input id="refund" name="refund" inputMode="decimal" placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason</Label>
              <Input id="reason" name="reason" placeholder="Damaged pack" required />
            </div>

            <div className="flex items-end gap-2 pb-2">
              <input id="restock" name="restock" type="checkbox" className="size-4 rounded border-input" />
              <Label htmlFor="restock" className="font-normal">
                Put goods back in stock on receive
              </Label>
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Save return
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Return list</CardTitle>
        </CardHeader>
        <CardContent>
          {returns.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No returns yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Refund</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {returns.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-mono text-xs">{request.number}</TableCell>
                    <TableCell>{request.customer?.name ?? "—"}</TableCell>
                    <TableCell>
                      {request.items.map((item) => (
                        <p key={item.id}>
                          {item.name} × {Number(item.quantity)}
                        </p>
                      ))}
                    </TableCell>
                    <TableCell>{request.reason}</TableCell>
                    <TableCell>{formatDateTime(request.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{request.status}</Badge>
                      {request.restocked ? (
                        <p className="mt-1 text-xs text-emerald-700">Stock back</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">{formatPaisa(request.refundPaisa)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(NEXT_STEPS[request.status] ?? []).map((step) => (
                          <form key={step.status} action={setReturnStatus}>
                            <input type="hidden" name="id" value={request.id} />
                            <input type="hidden" name="status" value={step.status} />
                            <Button type="submit" variant="outline" size="sm">
                              {step.label}
                            </Button>
                          </form>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
