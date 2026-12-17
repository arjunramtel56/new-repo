"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { placeOrder } from "@/actions/checkout";
import { formatPaisa } from "@/lib/money";
import { readCart, writeCart, type CartItem } from "@/components/store/add-to-cart";
import {
  deliveryChargeForDistrict,
  districtChoices,
  type DeliveryZoneOption,
} from "@/lib/delivery";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CartView({
  slug,
  codEnabled,
  esewaEnabled,
  khaltiEnabled,
  fonepayEnabled,
  deliveryChargePaisa,
  freeAbovePaisa,
  zones,
  error,
}: {
  slug: string;
  codEnabled: boolean;
  esewaEnabled: boolean;
  khaltiEnabled: boolean;
  fonepayEnabled: boolean;
  deliveryChargePaisa: number;
  freeAbovePaisa: number | null;
  zones: DeliveryZoneOption[];
  error?: string;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [district, setDistrict] = useState("");

  useEffect(() => {
    function sync() {
      setItems(readCart(slug));
      setLoaded(true);
    }
    // Read the cart after the first paint, then on every cart change.
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("reactify-cart", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("reactify-cart", sync);
    };
  }, [slug]);

  function update(productId: string, quantity: number) {
    const next = items
      .map((item) =>
        item.productId === productId ? { ...item, quantity: Math.max(0, quantity) } : item,
      )
      .filter((item) => item.quantity > 0);
    setItems(next);
    writeCart(slug, next);
  }

  if (!loaded) return <p className="text-sm text-muted-foreground">Loading cart…</p>;

  if (items.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-muted-foreground">Your cart is empty.</p>
        <Button asChild variant="outline">
          <Link href={`/store/${slug}`}>Browse products</Link>
        </Button>
      </div>
    );
  }

  const subtotal = items.reduce((sum, item) => sum + item.pricePaisa * item.quantity, 0);
  const districts = districtChoices(zones);
  const hasZones = zones.length > 0;
  const deliveryPaisa = deliveryChargeForDistrict(zones, district, subtotal, {
    chargePaisa: deliveryChargePaisa,
    freeAbovePaisa,
  });
  const total = subtotal + (deliveryPaisa ?? 0);
  const methods = [
    ...(codEnabled ? [{ value: "COD", label: "Cash on delivery" }] : []),
    ...(esewaEnabled ? [{ value: "ESEWA", label: "eSewa" }] : []),
    ...(khaltiEnabled ? [{ value: "KHALTI", label: "Khalti" }] : []),
    ...(fonepayEnabled ? [{ value: "FONEPAY", label: "Fonepay QR" }] : []),
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between gap-3 border-b pb-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">{formatPaisa(item.pricePaisa)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(event) => update(item.productId, Number(event.target.value))}
                  className="w-16"
                />
                <Button variant="ghost" size="sm" onClick={() => update(item.productId, 0)}>
                  Remove
                </Button>
              </div>
            </div>
          ))}
          <div className="flex justify-between pt-2 text-sm">
            <span className="text-muted-foreground">Items</span>
            <span>{formatPaisa(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Delivery</span>
            <span>
              {deliveryPaisa === null
                ? "Choose district"
                : deliveryPaisa === 0
                  ? "Free"
                  : formatPaisa(deliveryPaisa)}
            </span>
          </div>
          {!hasZones && freeAbovePaisa !== null && deliveryPaisa !== null && deliveryPaisa > 0 ? (
            <p className="text-xs text-muted-foreground">
              Free delivery above {formatPaisa(freeAbovePaisa)}.
            </p>
          ) : null}
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{formatPaisa(total)}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Checkout</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="mb-3 rounded-md bg-destructive/10 p-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {methods.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This store has no payment method enabled. Please contact the business.
            </p>
          ) : (
            <form
              action={placeOrder}
              className="space-y-3"
              onSubmit={() => toast.info("Placing your order…")}
            >
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="cart" value={JSON.stringify(items)} />
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" required placeholder="98XXXXXXXX" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (needed for Khalti)</Label>
                <Input id="email" name="email" type="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Delivery address</Label>
                <Textarea id="address" name="address" rows={2} required />
              </div>
              {hasZones ? (
                <div className="space-y-2">
                  <Label htmlFor="district">District</Label>
                  <select
                    id="district"
                    name="district"
                    required
                    value={district}
                    onChange={(event) => setDistrict(event.target.value)}
                    className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm"
                  >
                    <option value="">Choose your district</option>
                    {districts.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    The delivery charge depends on your district.
                  </p>
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input id="notes" name="notes" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="coupon">Coupon code</Label>
                <Input id="coupon" name="coupon" placeholder="Optional" />
                <p className="text-xs text-muted-foreground">
                  The discount is applied to the order.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="method">Payment</Label>
                <select
                  id="method"
                  name="method"
                  required
                  className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm"
                >
                  {methods.map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800">
                Place order
              </Button>
              <p className="text-xs text-muted-foreground">
                The business confirms your order. Stock is reserved when you order.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
