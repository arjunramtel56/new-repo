"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  LayoutDashboard,
  Package,
  RotateCcw,
  Settings,
  ShoppingCart,
  Star,
  Store,
  TicketPercent,
  Truck,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/pos", label: "POS", icon: Store, billing: true },
  { href: "/dashboard/invoices", label: "Invoices", icon: FileText, billing: true },
  { href: "/dashboard/credit-notes", label: "Credit notes", icon: CreditCard, billing: true },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard, billing: true },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3, billing: true },
  { href: "/dashboard/purchases", label: "Purchases", icon: Truck, billing: true },
  { href: "/dashboard/expenses", label: "Expenses", icon: Wallet, billing: true },
  { href: "/dashboard/products", label: "Products", icon: Package },
  { href: "/dashboard/categories", label: "Categories", icon: FolderTree },
  { href: "/dashboard/stock", label: "Stock", icon: Boxes },
  { href: "/dashboard/import", label: "Import", icon: Upload },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart, ecommerce: true },
  { href: "/dashboard/returns", label: "Returns", icon: RotateCcw, ecommerce: true },
  { href: "/dashboard/coupons", label: "Coupons", icon: TicketPercent, ecommerce: true },
  { href: "/dashboard/reviews", label: "Reviews", icon: Star, ecommerce: true },
  { href: "/dashboard/settings/storefront", label: "Storefront", icon: Store, ecommerce: true },
  { href: "/dashboard/settings/team", label: "Team", icon: Users },
  { href: "/dashboard/settings/plan", label: "Plan", icon: CreditCard },
  { href: "/dashboard/settings/business", label: "Settings", icon: Settings },
];

export function AppSidebar({
  billing,
  ecommerce,
}: {
  billing: boolean;
  ecommerce: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3 py-4">
      {links
        .filter((link) => !(link.billing && !billing) && !(link.ecommerce && !ecommerce))
        .map((link) => {
          const active =
            link.href === "/dashboard"
              ? pathname === link.href
              : pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground",
                active && "bg-emerald-50 text-emerald-800 hover:bg-emerald-50",
              )}
            >
              <Icon className="size-4" />
              {link.label}
            </Link>
          );
        })}
    </nav>
  );
}
