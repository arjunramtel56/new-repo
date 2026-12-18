import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const organization = await prisma.organization.findUnique({
    where: { slug },
    include: { storefront: true },
  });
  if (!organization || organization.isSuspended) notFound();
  if (organization.storefront && !organization.storefront.isPublished) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">This store is not open yet</h1>
          <p className="text-muted-foreground">Please come back later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4">
          <Link href={`/store/${slug}`} className="min-w-0">
            <p className="truncate text-lg font-semibold">{organization.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {organization.storefront?.tagline ?? "Online store"}
            </p>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">Digital Billing System</Link>
            </Button>
            <Button asChild size="sm" className="bg-emerald-700 hover:bg-emerald-800">
              <Link href={`/store/${slug}/cart`}>Cart</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-muted/30">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">{organization.name}</p>
          <p>{organization.storefront?.address ?? organization.address ?? ""}</p>
          <p>{organization.storefront?.phone ?? organization.phone ?? ""}</p>
          <div className="mt-3 space-y-1 text-xs">
            {organization.registrationNumber ? (
              <p>Registration no.: {organization.registrationNumber}</p>
            ) : null}
            {organization.panNumber ? <p>PAN: {organization.panNumber}</p> : null}
            {organization.vatNumber ? <p>VAT no.: {organization.vatNumber}</p> : null}
            {organization.ecommerceListingNo ? (
              <p>E-commerce listing no.: {organization.ecommerceListingNo}</p>
            ) : null}
            {organization.grievanceContact ? (
              <p>Grievance contact: {organization.grievanceContact}</p>
            ) : null}
          </div>
          <p className="mt-2 text-xs">
            Prices in NPR. Delivery charge is shown at checkout. Return terms are shown on
            each product page.
          </p>
        </div>
      </footer>
    </div>
  );
}
