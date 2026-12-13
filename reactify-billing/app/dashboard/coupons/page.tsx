import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { createCoupon, toggleCoupon } from "@/actions/coupon";
import { formatPaisa } from "@/lib/money";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function CouponsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization } = await requireBusiness();
  const { error } = await searchParams;

  const coupons = await prisma.coupon.findMany({
    where: { businessId: organization.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Coupons</h1>
        <p className="text-sm text-muted-foreground">
          Discount codes for the online shop.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New coupon</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createCoupon} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="code">Code</Label>
              <Input id="code" name="code" placeholder="DASHAIN10" required className="uppercase" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select name="type" defaultValue="PERCENT">
                <SelectTrigger id="type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Percent off</SelectItem>
                  <SelectItem value="FIXED">Fixed NPR off</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="value">Value</Label>
              <Input id="value" name="value" inputMode="decimal" placeholder="10 or 200" required />
              <p className="text-xs text-muted-foreground">Percent (1–100) or NPR amount.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="minOrder">Minimum order (NPR)</Label>
              <Input id="minOrder" name="minOrder" inputMode="decimal" placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxUses">Use limit (optional)</Label>
              <Input id="maxUses" name="maxUses" type="number" min="1" placeholder="100" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endsAt">Ends on (optional)</Label>
              <Input id="endsAt" name="endsAt" type="date" />
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Create coupon
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coupon list</CardTitle>
        </CardHeader>
        <CardContent>
          {coupons.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No coupons yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Minimum order</TableHead>
                  <TableHead>Used</TableHead>
                  <TableHead>Ends</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((coupon) => (
                  <TableRow key={coupon.id}>
                    <TableCell className="font-mono">{coupon.code}</TableCell>
                    <TableCell>
                      {coupon.type === "PERCENT"
                        ? `${coupon.valueBp / 100}%`
                        : formatPaisa(coupon.valuePaisa)}
                    </TableCell>
                    <TableCell>{formatPaisa(coupon.minOrderPaisa)}</TableCell>
                    <TableCell>
                      {coupon.usedCount}
                      {coupon.maxUses ? ` / ${coupon.maxUses}` : ""}
                    </TableCell>
                    <TableCell>{coupon.endsAt ? formatDate(coupon.endsAt) : "—"}</TableCell>
                    <TableCell>
                      <Badge variant={coupon.isActive ? "secondary" : "outline"}>
                        {coupon.isActive ? "Active" : "Off"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <form action={toggleCoupon}>
                        <input type="hidden" name="id" value={coupon.id} />
                        <Button type="submit" variant="outline" size="sm">
                          {coupon.isActive ? "Stop" : "Start"}
                        </Button>
                      </form>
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
