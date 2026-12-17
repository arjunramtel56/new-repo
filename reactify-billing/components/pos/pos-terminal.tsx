"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, Search, Trash2, Wifi, WifiOff } from "lucide-react";
import { createPosSale, syncQueuedSale, type PosLine, type PosPayment } from "@/actions/pos";
import { flushQueue, pendingCount, queueSale } from "@/lib/offline/pos-db";
import { calcTotals, digitalVatDiscount } from "@/lib/vat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type PosProduct = {
  id: string;
  name: string;
  sku: string;
  pricePaisa: number;
  stockQty: number;
  trackStock: boolean;
};

export type PosCustomer = { id: string; name: string; phone: string | null };

type Line = PosLine & {
  key: string;
  stockQty: number;
  trackStock: boolean;
  sku: string;
  taxRateBp: number;
};

const METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "ESEWA", label: "eSewa" },
  { value: "KHALTI", label: "Khalti" },
  { value: "FONEPAY", label: "Fonepay" },
  { value: "CARD", label: "Card" },
  { value: "BANK", label: "Bank transfer" },
] as const;

function npr(paisa: number) {
  return (paisa / 100).toFixed(2);
}

export function PosTerminal({
  products,
  customers,
  vatRegistered,
}: {
  products: PosProduct[];
  customers: PosCustomer[];
  vatRegistered: boolean;
}) {
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [invoiceDiscount, setInvoiceDiscount] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [creditSale, setCreditSale] = useState(false);
  const [cashAmount, setCashAmount] = useState("");
  const [digitalAmount, setDigitalAmount] = useState("");
  const [digitalMethod, setDigitalMethod] = useState<(typeof METHODS)[number]["value"]>("ESEWA");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [online, setOnline] = useState(true);
  const [queued, setQueued] = useState(0);
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  async function syncNow() {
    const rows = await pendingCount();
    setQueued(rows);
    if (rows === 0 || !navigator.onLine) return;
    const result = await flushQueue(async (payload) => {
      const response = await syncQueuedSale(payload);
      if (!response.ok) throw new Error(response.message);
    });
    setQueued(await pendingCount());
    if (result.sent > 0) {
      setMessage(`${result.sent} offline sale(s) sent.`);
    }
  }

  useEffect(() => {
    // Run after the first paint, so the effect body does not set state directly.
    const timer = window.setTimeout(() => void syncNow(), 0);
    window.addEventListener("online", syncNow);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", syncNow);
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products.slice(0, 12);
    return products
      .filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query),
      )
      .slice(0, 12);
  }, [products, search]);

  function addProduct(product: PosProduct) {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        return current.map((line) =>
          line.key === existing.key ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [
        ...current,
        {
          key: `${product.id}-${Date.now()}`,
          productId: product.id,
          description: product.name,
          quantity: 1,
          unitPricePaisa: product.pricePaisa,
          discountPaisa: 0,
          taxRateBp: vatRegistered ? 1300 : 0,
          stockQty: product.stockQty,
          trackStock: product.trackStock,
          sku: product.sku,
        },
      ];
    });
    setSearch("");
    searchRef.current?.focus();
  }

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  const totals = calcTotals({
    lines: lines.map((line) => ({
      quantity: line.quantity,
      unitPricePaisa: line.unitPricePaisa,
      discountPaisa: line.discountPaisa,
      taxRateBp: vatRegistered ? line.taxRateBp : 0,
    })),
    invoiceDiscountPaisa: Math.max(0, Math.round(Number(invoiceDiscount || 0) * 100)),
    vatRateBp: vatRegistered ? 1300 : 0,
  });
  const subtotal = totals.subtotalPaisa;
  const discountPaisa = totals.discountPaisa;

  const cashPaisa = Math.max(0, Math.round(Number(cashAmount || 0) * 100));
  const digitalPaisa = Math.max(0, Math.round(Number(digitalAmount || 0) * 100));

  // A full digital payment gets 10% off the VAT. The cashier can type either
  // the bill amount or the discounted amount in the Digital box.
  const maxVatDiscount = vatRegistered ? digitalVatDiscount(totals.vatPaisa) : 0;
  const paidAllDigital =
    !creditSale &&
    cashPaisa === 0 &&
    digitalPaisa > 0 &&
    digitalPaisa >= totals.totalPaisa - maxVatDiscount;
  const vatDiscountPaisa = paidAllDigital ? maxVatDiscount : 0;
  const total = totals.totalPaisa - vatDiscountPaisa;
  const paid = creditSale
    ? 0
    : cashPaisa + digitalPaisa === 0
      ? total
      : Math.min(total, cashPaisa + digitalPaisa);
  const due = creditSale ? 0 : Math.max(0, total - paid);

  const payments: PosPayment[] = [];
  if (!creditSale) {
    const cashPay = Math.min(cashPaisa, total);
    if (cashPay > 0) payments.push({ method: "CASH", amountPaisa: cashPay });
    if (digitalPaisa > 0) {
      const digitalPay = Math.min(digitalPaisa, Math.max(0, total - cashPay));
      if (digitalPay > 0) {
        payments.push({ method: digitalMethod, amountPaisa: digitalPay, reference: reference || undefined });
      }
    }
    if (payments.length === 0 && total > 0) payments.push({ method: "CASH", amountPaisa: total });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (lines.length === 0) {
      event.preventDefault();
      setMessage("Add at least one item.");
      return;
    }
    if (creditSale && !customerId) {
      event.preventDefault();
      setMessage("Choose a customer for a credit sale.");
      return;
    }
    if (due > 0) {
      event.preventDefault();
      setMessage("Payment is less than the total. Add the balance as cash or digital.");
      return;
    }
    if (!navigator.onLine) {
      event.preventDefault();
      await queueSale({ items: lines, payments, customerId: customerId || null, discountPaisa, note });
      setLines([]);
      setCashAmount("");
      setDigitalAmount("");
      setInvoiceDiscount("");
      setNote("");
      setQueued(await pendingCount());
      setMessage("Offline. Sale saved on this device and will be sent when online.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search product or scan barcode, then press Enter"
                className="pl-9"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (filtered[0]) addProduct(filtered[0]);
                  }
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {filtered.map((product) => {
                const out = product.trackStock && product.stockQty <= 0;
                return (
                  <Button
                    key={product.id}
                    type="button"
                    variant="outline"
                    disabled={out}
                    onClick={() => addProduct(product)}
                    className="h-auto flex-col items-start gap-0 px-3 py-2 text-left"
                  >
                    <span className="text-sm font-medium">{product.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {product.sku} · {npr(product.pricePaisa)}
                      {product.trackStock ? ` · stock ${product.stockQty}` : ""}
                    </span>
                  </Button>
                );
              })}
              {filtered.length === 0 ? (
                <p className="text-sm text-muted-foreground">No matching product.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cart</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items yet. Pick a product above.</p>
            ) : (
              lines.map((line) => (
                <div key={line.key} className="grid grid-cols-12 items-end gap-2 border-b pb-3">
                  <div className="col-span-12 sm:col-span-4">
                    <p className="text-sm font-medium">{line.description}</p>
                    <p className="font-mono text-xs text-muted-foreground">{line.sku}</p>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Label className="text-xs">Qty</Label>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="size-8"
                        onClick={() =>
                          updateLine(line.key, { quantity: Math.max(0, line.quantity - 1) })
                        }
                      >
                        <Minus className="size-3" />
                      </Button>
                      <Input
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(line.key, { quantity: Number(event.target.value) || 0 })
                        }
                        inputMode="decimal"
                        className="h-8 w-14 text-center"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="size-8"
                        onClick={() => updateLine(line.key, { quantity: line.quantity + 1 })}
                      >
                        <Plus className="size-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Label className="text-xs">Rate</Label>
                    <Input
                      value={npr(line.unitPricePaisa)}
                      onChange={(event) =>
                        updateLine(line.key, {
                          unitPricePaisa: Math.max(0, Math.round(Number(event.target.value) * 100 || 0)),
                        })
                      }
                      inputMode="decimal"
                      className="h-8"
                    />
                  </div>
                  {vatRegistered ? (
                    <div className="col-span-4 sm:col-span-1">
                      <Label className="text-xs">VAT</Label>
                      <select
                        value={line.taxRateBp}
                        onChange={(event) =>
                          updateLine(line.key, { taxRateBp: Number(event.target.value) })
                        }
                        aria-label="VAT rate"
                        className="h-8 w-full rounded-md border bg-transparent px-1 text-sm"
                      >
                        <option value={1300}>13%</option>
                        <option value={500}>5%</option>
                        <option value={0}>0%</option>
                      </select>
                    </div>
                  ) : null}
                  <div className="col-span-3 sm:col-span-2 text-right">
                    <p className="text-xs text-muted-foreground">Line total</p>
                    <p className="text-sm font-semibold">
                      {npr(Math.max(0, Math.round(line.unitPricePaisa * line.quantity - line.discountPaisa)))}
                    </p>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setLines((current) => current.filter((row) => row.key !== line.key))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <form ref={formRef} action={createPosSale} onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="items" value={JSON.stringify(lines)} />
        <input type="hidden" name="payments" value={JSON.stringify(payments)} />
        <input type="hidden" name="discountPaisa" value={discountPaisa} />
        <input type="hidden" name="customerId" value={customerId} />
        <input type="hidden" name="note" value={note} />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Payment</CardTitle>
            <Badge variant={online ? "secondary" : "destructive"} className="gap-1">
              {online ? <Wifi className="size-3" /> : <WifiOff className="size-3" />}
              {online ? "Online" : `Offline${queued ? ` · ${queued} queued` : ""}`}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>Customer</Label>
              <select
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              >
                <option value="">Walk-in customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` · ${customer.phone}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={creditSale}
                onChange={(event) => setCreditSale(event.target.checked)}
                className="size-4 rounded border-input"
              />
              Credit sale (pay later)
            </label>
            {creditSale ? (
              <p className="text-xs text-muted-foreground">
                No payment now. The bill goes to the customer&apos;s udharo ledger.
              </p>
            ) : null}

            <div className="space-y-1 rounded-md bg-muted/50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{npr(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span>{npr(discountPaisa)}</span>
              </div>
              {vatRegistered ? (
                totals.vatLines.length > 0 ? (
                  totals.vatLines.map((row) => (
                    <div key={row.rateBp} className="flex justify-between">
                      <span className="text-muted-foreground">VAT {row.rateBp / 100}%</span>
                      <span>{npr(row.vatPaisa)}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">VAT</span>
                    <span>{npr(0)}</span>
                  </div>
                )
              ) : null}
              {vatDiscountPaisa > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Digital payment VAT discount (10%)</span>
                  <span>- {npr(vatDiscountPaisa)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t pt-1 text-base font-semibold">
                <span>Total</span>
                <span>NPR {npr(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {creditSale ? "On credit" : "Due"}
                </span>
                <span
                  className={creditSale || due > 0 ? "text-amber-700" : "text-emerald-700"}
                >
                  {npr(creditSale ? total : due)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount">Invoice discount (NPR)</Label>
              <Input
                id="discount"
                value={invoiceDiscount}
                onChange={(event) => setInvoiceDiscount(event.target.value)}
                inputMode="decimal"
                placeholder="0.00"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="cash">Cash</Label>
                <Input
                  id="cash"
                  value={creditSale ? "" : cashAmount}
                  onChange={(event) => setCashAmount(event.target.value)}
                  disabled={creditSale}
                  inputMode="decimal"
                  placeholder={creditSale ? "Not paid now" : npr(total)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="digital">Digital</Label>
                <Input
                  id="digital"
                  value={creditSale ? "" : digitalAmount}
                  onChange={(event) => setDigitalAmount(event.target.value)}
                  disabled={creditSale}
                  inputMode="decimal"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Digital method</Label>
                <select
                  value={digitalMethod}
                  onChange={(event) =>
                    setDigitalMethod(event.target.value as (typeof METHODS)[number]["value"])
                  }
                  className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                >
                  {METHODS.filter((method) => method.value !== "CASH").map((method) => (
                    <option key={method.value} value={method.value}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reference">Reference</Label>
                <Input
                  id="reference"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Txn id"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note</Label>
              <Input id="note" value={note} onChange={(event) => setNote(event.target.value)} />
            </div>

            {vatRegistered && maxVatDiscount > 0 ? (
              <p className="text-xs text-muted-foreground">
                Full payment by eSewa, Khalti, Fonepay, card or bank gets 10% off
                VAT. Pay NPR {npr(totals.totalPaisa - maxVatDiscount)} and save NPR{" "}
                {npr(maxVatDiscount)}.
              </p>
            ) : null}

            <Button
              type="submit"
              className="w-full bg-emerald-700 hover:bg-emerald-800"
              disabled={lines.length === 0}
            >
              {creditSale ? `Save credit sale NPR ${npr(total)}` : `Charge NPR ${npr(total)} and print`}
            </Button>
            {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
