import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/actions/auth";
import { getSession } from "@/lib/tenant";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/businesses", label: "Businesses" },
  { href: "/admin/website/settings", label: "Site settings" },
  { href: "/admin/website/banners", label: "Banners" },
  { href: "/admin/website/menus", label: "Menus" },
  { href: "/admin/website/pages", label: "Pages" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "super_admin") redirect("/dashboard");

  const navigation = (
    <>
      <div className="flex h-16 items-center border-b border-white/10 px-5">
        <Link href="/admin" className="font-semibold tracking-tight">
          Reactify Admin
        </Link>
      </div>
      <nav className="flex flex-col gap-1 p-3">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 p-3">
        <form action={logout}>
          <Button variant="ghost" className="w-full justify-start text-slate-300 hover:bg-white/10 hover:text-white">
            Log out
          </Button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex min-h-svh">
      <aside className="hidden w-60 shrink-0 border-r bg-slate-950 text-slate-200 lg:flex lg:flex-col">
        {navigation}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-background px-4 lg:px-6">
          <div className="flex items-center gap-2">
            <MobileNav
              title="Admin menu"
              contentClassName="bg-slate-950 text-slate-200 [&_[data-slot=sheet-header]]:border-white/10 [&_[data-slot=sheet-title]]:text-slate-100 [&_[data-slot=sheet-close]]:text-slate-300 [&_[data-slot=sheet-close]]:hover:bg-white/10 [&_[data-slot=sheet-close]]:hover:text-white"
            >
              {navigation}
            </MobileNav>
            <p className="text-sm font-medium">Super Admin</p>
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">{session.user.email}</p>
        </header>
        <main className="flex-1 bg-muted/20 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
