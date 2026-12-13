import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireBusiness } from "@/lib/tenant";
import { updateCustomer } from "@/actions/customer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { organization } = await requireBusiness();
  const { id } = await params;
  const customer = await prisma.customer.findFirst({
    where: { id, businessId: organization.id },
  });
  if (!customer) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Edit customer</h1>
        <Button asChild variant="outline">
          <Link href={`/dashboard/customers/${customer.id}/statement`}>
            Print statement
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{customer.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateCustomer} className="space-y-4">
            <input type="hidden" name="id" value={customer.id} />
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={customer.name} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={customer.phone ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="panNumber">PAN</Label>
                <Input id="panNumber" name="panNumber" defaultValue={customer.panNumber ?? ""} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={customer.email ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" defaultValue={customer.address ?? ""} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Save
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/customers">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
