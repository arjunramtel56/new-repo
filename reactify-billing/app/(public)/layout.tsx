import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";

// The header menu comes from the database and can change in /admin/website.
// Render on each request so the build never needs a database connection.
export const dynamic = "force-dynamic";

const NAV = [
  { label: "Features", url: "/features" },
  { label: "Pricing", url: "/pricing" },
  { label: "About", url: "/about" },
  { label: "Contact", url: "/contact" },
];

const LEGAL = [
  { label: "Terms of service", url: "/terms" },
  { label: "Privacy policy", url: "/privacy" },
  { label: "Contact", url: "/contact" },
];

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The public page must still open when the database is down or empty.
  const menu = await prisma.menu
    .findUnique({
      where: { key: "header" },
      include: {
        items: { where: { parentId: null }, orderBy: { sortOrder: "asc" } },
      },
    })
    .catch(() => null);

  // Admin menu items come first, then any default link they do not cover.
  const menuItems =
    menu?.items.map((item) => ({ label: item.label, url: item.url })) ?? [];
  const items = [
    ...menuItems,
    ...NAV.filter(
      (link) =>
        !menuItems.some(
          (item) =>
            item.url === link.url ||
            item.label.toLowerCase() === link.label.toLowerCase(),
        ),
    ),
  ];
  const footerPages = items.filter((item) => item.url !== "/");

  return (
    <div className="flex min-h-svh flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white">
              R
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">
              Reactify
            </span>
          </Link>

          <nav className="hidden items-center gap-1 text-sm md:flex">
            {items.map((item) => (
              <Link
                key={item.url + item.label}
                href={item.url}
                className="rounded-md px-3 py-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Log in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-emerald-700 hover:bg-emerald-800"
            >
              <Link href="/register">Start free</Link>
            </Button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto border-t px-4 py-2 text-sm md:hidden">
          {items.map((item) => (
            <Link
              key={item.url + item.label}
              href={item.url}
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-slate-600"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-slate-50">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white">
                R
              </span>
              <span className="font-semibold text-slate-900">
                Reactify Billing System
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Billing and online selling for Nepali businesses. Made in
              Kathmandu.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-medium text-slate-900">Product</p>
            <ul className="space-y-2 text-slate-600">
              {footerPages.map((item) => (
                <li key={item.url}>
                  <Link href={item.url} className="hover:text-emerald-700">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-medium text-slate-900">Company</p>
            <ul className="space-y-2 text-slate-600">
              {LEGAL.map((item) => (
                <li key={item.url}>
                  <Link href={item.url} className="hover:text-emerald-700">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/store/sunrise-traders" className="hover:text-emerald-700">
                  Demo storefront
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <p className="font-medium text-slate-900">Contact</p>
            <ul className="space-y-2 text-slate-600">
              <li>Kathmandu, Nepal</li>
              <li>
                <a href="mailto:hello@reactify.np" className="hover:text-emerald-700">
                  hello@reactify.np
                </a>
              </li>
              <li>
                <a href="tel:+9779800000000" className="hover:text-emerald-700">
                  +977 98-0000-0000
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Reactify Billing System. All rights reserved.</p>
            <p>Prices in NPR · Asia/Kathmandu time · PAN and 13% VAT ready</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
