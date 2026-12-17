import Link from "next/link";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Topbar } from "@/components/layout/topbar";
import { getBusinessContext, getSession } from "@/lib/tenant";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getBusinessContext();
  if (!context) {
    const session = await getSession();
    if (!session) redirect("/login");
    if (session.user.role === "super_admin") redirect("/admin");
    redirect("/register");
  }

  const billing =
    context.organization.businessType !== "ECOMMERCE" &&
    (context.organization.plan?.allowBilling ?? true);
  const ecommerce =
    context.organization.businessType !== "BILLING" &&
    (context.organization.plan?.allowEcommerce ?? false);

  const navigation = (
    <>
      <AppSidebar billing={billing} ecommerce={ecommerce} />
      <div className="mt-auto border-t px-5 py-4 text-xs text-muted-foreground">
        Nepal · NPR · Asia/Kathmandu
      </div>
    </>
  );

  return (
    <div className="flex min-h-svh">
      <aside className="hidden w-60 shrink-0 border-r bg-muted/30 lg:flex lg:flex-col">
        <div className="flex h-16 items-center border-b px-5">
          <Link href="/dashboard" className="font-semibold tracking-tight">
            Reactify
          </Link>
        </div>
        {navigation}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          name={context.session.user.name}
          email={context.session.user.email}
          businessName={context.organization.name}
          role={context.role}
          planName={context.organization.plan?.name ?? "No plan"}
          menu={
            <MobileNav title="Menu" contentClassName="bg-muted/30">
              {navigation}
            </MobileNav>
          }
        />
        <main className="flex-1 bg-muted/20 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
