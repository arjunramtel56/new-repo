"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export type CartItem = {
  productId: string;
  name: string;
  pricePaisa: number;
  quantity: number;
};

export function cartKey(slug: string) {
  return `reactify-cart:${slug}`;
}

export function readCart(slug: string): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(cartKey(slug));
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeCart(slug: string, items: CartItem[]) {
  window.localStorage.setItem(cartKey(slug), JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("reactify-cart", { detail: slug }));
}

export function AddToCart({
  slug,
  item,
  disabled,
}: {
  slug: string;
  item: { productId: string; name: string; pricePaisa: number };
  disabled?: boolean;
}) {
  const [added, setAdded] = useState(false);

  function add() {
    const cart = readCart(slug);
    const existing = cart.find((line) => line.productId === item.productId);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...item, quantity: 1 });
    }
    writeCart(slug, cart);
    setAdded(true);
    toast.success(`${item.name} added to cart`);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <Button
      type="button"
      size="sm"
      onClick={add}
      disabled={disabled}
      className="bg-emerald-700 hover:bg-emerald-800"
    >
      {disabled ? "Out of stock" : added ? "Added" : "Add to cart"}
    </Button>
  );
}
