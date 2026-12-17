"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { createInvoice, updateDraftInvoice } from "@/actions/invoice";
import { calcTotals } from "@/lib/vat";
import { formatPaisa, paisaToInput, nprToPaisa } from "@/lib/money";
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
import { Textarea } from "@/components/ui/textarea";

type Product = {
  id: string;
  name: string;
  sku: string;
  pricePaisa: number;
  stockQty: string;
  trackStock: boolean;
};

type Customer = { id: string; name: string; panNumber: string | null };

type Line = {
  key: string;
  productId: string;
  description: string;
  quantity: string;
  price: string;
  discount: string;
  /** VAT rate in basis points: 0, 500 or 1300. */
  taxRate: string;
};

export type InvoiceInitial = {
  id: string;
  customerId: string | null;
  notes: string | null;
  discountPaisa: number;
  dueDate: string;
  items: {
    productId: string | null;
    description: string;
    quantity: string;
    unitPricePaisa: number;
    discountPaisa: number;
    taxRateBp: number;
  }[];
};

function emptyLine(vatRegistered = false): Line {
  return {
    key: crypto.randomUUID(),
    productId: "",
    description: "",
    quantity: "1",
    price: "",
    discount: "",
    taxRate: vatRegistered ? "1300" : "0",
  };
}

export function InvoiceForm({
  products,
  customers,
  vatRegistered,
  invoice,
}: {
  products: Product[];
  customers: Customer[];
  vatRegistered: boolean;
  invoice?: InvoiceInitial;
}) {
  const [lines, setLines] = useState<Line[]>(
    invoice
      ? invoice.items.map((item) => ({
          key: crypto.randomUUID(),
          productId: item.productId ?? "",
          description: item.description,
          quantity: String(Number(item.quantity)),
          price: paisaToInput(item.unitPricePaisa),
          discount: item.discountPaisa ? paisaToInput(item.discountPaisa) : "",
          taxRate: String(vatRegistered ? item.taxRateBp : 0),
        }))
      : [emptyLine(vatRegistered)],
  );
  const [customerId, setCustomerId] = useState(invoice?.customerId ?? "");
  const [invoiceDiscount, setInvoiceDiscount] = useState(
    invoice?.discountPaisa ? paisaToInput(invoice.discountPaisa) : "",
  );

  const totals = useMemo(
    () =>
      calcTotals({
        lines: lines.map((line) => ({
          quantity: Number(line.quantity) || 0,
          unitPricePaisa: nprToPaisa(line.price || "0"),
          discountPaisa: nprToPaisa(line.discount || "0"),
          taxRateBp: vatRegistered ? Number(line.taxRate) || 0 : 0,
        })),
        invoiceDiscountPaisa: nprToPaisa(invoiceDiscount || "0"),
        vatRateBp: vatRegistered ? 1300 : 0,
      }),
    [lines, invoiceDiscount, vatRegistered],
  );

  const payload = JSON.stringify(
    lines
      .filter((line) => line.description.trim() && Number(line.quantity) > 0)
      .map((line) => ({
        productId: line.productId || null,
        description: line.description.trim(),
        quantity: Number(line.quantity),
        unitPricePaisa: nprToPaisa(line.price || "0"),
        discountPaisa: nprToPaisa(line.discount || "0"),
        taxRateBp: vatRegistered ? Number(line.taxRate) || 0 : 0,
      })),
  );

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function pickProduct(key: string, productId: string) {
    const product = products.find((item) => item.id === productId);
    updateLine(key, {
      productId,
      description: product?.name ?? "",
      price: product ? paisaToInput(product.pricePaisa) : "",
    });
  }

  const action = invoice ? updateDraftInvoice : createInvoice;
  const selectedCustomer = customers.find((customer) => customer.id === customerId);

  return (
    <form action={action} className="space-y-6">
      {invoice ? <input type="hidden" name="id" value={invoice.id} /> : null}
      <input type="hidden" name="items" value={payload} />
      <input type="hidden" name="customerId" value={customerId} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bill to</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2 sm:col-span-2">
            <Label>Customer</Label>
            <Select
              value={customerId || "walk-in"}
              onValueChange={(value) =>
                setCustomerId(value === "walk-in" ? "" : (value ?? ""))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walk-in">Walk-in customer</SelectItem>
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.panNumber ? ` · PAN ${customer.panNumber}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="dueDate">Due date</Label>
            <Input id="dueDate" name="dueDate" type="date" defaultValue={invoice?.dueDate ?? ""} />
          </div>
          {selectedCustomer?.panNumber ? (
            <p className="text-sm text-muted-foreground sm:col-span-3">
              PAN on this invoice: <span className="font-mono">{selectedCustomer.panNumber}</span>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Items</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLines((prev) => [...prev, emptyLine(vatRegistered)])}
          >
            <Plus className="mr-1 size-4" /> Add line
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {lines.map((line) => (
            <div
              key={line.key}
              className="grid gap-2 rounded-lg border p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-3">
                <Label className="text-xs">Product</Label>
                <Select
                  value={line.productId || "custom"}
                  onValueChange={(value) =>
                    value === "custom"
                      ? updateLine(line.key, { productId: "" })
                      : pickProduct(line.key, value ?? "")
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Custom line" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Custom line</SelectItem>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name} ({Number(product.stockQty)} in stock)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Description</Label>
                <Input
                  value={line.description}
                  onChange={(event) =>
                    updateLine(line.key, { description: event.target.value })
                  }
                  placeholder="Item"
                />
              </div>
              <div className="sm:col-span-1">
                <Label className="text-xs">Qty</Label>
                <Input
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={line.quantity}
                  onChange={(event) =>
                    updateLine(line.key, { quantity: event.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Rate (NPR)</Label>
                <Input
                  inputMode="decimal"
                  value={line.price}
                  onChange={(event) => updateLine(line.key, { price: event.target.value })}
                />
              </div>
              <div className="sm:col-span-1">
                <Label className="text-xs">Disc.</Label>
                <Input
                  inputMode="decimal"
                  value={line.discount}
                  onChange={(event) =>
                    updateLine(line.key, { discount: event.target.value })
                  }
                />
              </div>
              {vatRegistered ? (
                <div className="sm:col-span-1">
                  <Label className="text-xs">VAT</Label>
                  <select
                    value={line.taxRate}
                    onChange={(event) =>
                      updateLine(line.key, { taxRate: event.target.value })
                    }
                    aria-label="VAT rate"
                    className="h-9 w-full rounded-md border bg-transparent px-1.5 text-sm"
                  >
                    <option value="1300">13%</option>
                    <option value="500">5%</option>
                    <option value="0">0%</option>
                  </select>
                </div>
              ) : null}
              <div className="flex justify-end sm:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setLines((prev) =>
                      prev.length === 1
                        ? [emptyLine(vatRegistered)]
                        : prev.filter((item) => item.key !== line.key),
                    )
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes and discount</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="discount">Invoice discount (NPR)</Label>
              <Input
                id="discount"
                name="discount"
                inputMode="decimal"
                value={invoiceDiscount}
                onChange={(event) => setInvoiceDiscount(event.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" defaultValue={invoice?.notes ?? ""} rows={3} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Totals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPaisa(totals.subtotalPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>- {formatPaisa(totals.discountPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxable</span>
              <span>{formatPaisa(totals.taxablePaisa)}</span>
            </div>
            {vatRegistered ? (
              totals.vatLines.length > 0 ? (
                totals.vatLines.map((row) => (
                  <div key={row.rateBp} className="flex justify-between">
                    <span className="text-muted-foreground">
                      VAT {row.rateBp / 100}% on {formatPaisa(row.taxablePaisa)}
                    </span>
                    <span>{formatPaisa(row.vatPaisa)}</span>
                  </div>
                ))
              ) : (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">VAT</span>
                  <span>{formatPaisa(0)}</span>
                </div>
              )
            ) : (
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT (not registered)</span>
                <span>{formatPaisa(0)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{formatPaisa(totals.totalPaisa)}</span>
            </div>

            <div className="flex flex-col gap-2 pt-3 sm:flex-row">
              {invoice ? (
                <Button type="submit" className="flex-1 bg-emerald-700 hover:bg-emerald-800">
                  Save draft
                </Button>
              ) : (
                <>
                  <Button
                    type="submit"
                    name="intent"
                    value="draft"
                    variant="outline"
                    className="flex-1"
                  >
                    Save draft
                  </Button>
                  <Button
                    type="submit"
                    name="intent"
                    value="issue"
                    className="flex-1 bg-emerald-700 hover:bg-emerald-800"
                  >
                    Issue invoice
                  </Button>
                </>
              )}
              <Button asChild type="button" variant="ghost">
                <Link href="/dashboard/invoices">Cancel</Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Issued invoices can no longer be edited or deleted. Use a credit note to
              correct them.
            </p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
