import { requireBusiness } from "@/lib/tenant";
import { updateBusiness } from "@/actions/business";
import { ErrorAlert } from "@/components/error-alert";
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

export const dynamic = "force-dynamic";

export default async function BusinessSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { organization, role } = await requireBusiness();
  const { error } = await searchParams;

  if (role !== "owner") {
    return (
      <p className="text-sm text-muted-foreground">
        Only the owner can change business settings.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Business settings</h1>
        <p className="text-sm text-muted-foreground">
          PAN and VAT decide what appears on your invoices.
        </p>
      </div>

      <ErrorAlert message={error} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Business details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateBusiness} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Business name</Label>
              <Input id="name" name="name" defaultValue={organization.name} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="businessType">What do you use?</Label>
              <Select name="businessType" defaultValue={organization.businessType}>
                <SelectTrigger id="businessType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BILLING">Billing only</SelectItem>
                  <SelectItem value="ECOMMERCE">E-commerce only</SelectItem>
                  <SelectItem value="BOTH">Billing and e-commerce</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="panNumber">PAN</Label>
                <Input id="panNumber" name="panNumber" defaultValue={organization.panNumber ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={organization.phone ?? ""} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" defaultValue={organization.address ?? ""} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="logo">Logo URL (optional)</Label>
              <Input
                id="logo"
                name="logo"
                type="url"
                placeholder="https://your-site.com/logo.png"
                defaultValue={organization.logo ?? ""}
              />
              <p className="text-xs text-muted-foreground">
                Shows on your invoices. Use an https link or a path that starts with /.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="registrationNumber">Registration no. (optional)</Label>
                <Input
                  id="registrationNumber"
                  name="registrationNumber"
                  defaultValue={organization.registrationNumber ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vatNumber">VAT no. (optional)</Label>
                <Input
                  id="vatNumber"
                  name="vatNumber"
                  defaultValue={organization.vatNumber ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ecommerceListingNo">E-commerce listing no. (optional)</Label>
                <Input
                  id="ecommerceListingNo"
                  name="ecommerceListingNo"
                  defaultValue={organization.ecommerceListingNo ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="grievanceContact">Grievance contact (optional)</Label>
                <Input
                  id="grievanceContact"
                  name="grievanceContact"
                  defaultValue={organization.grievanceContact ?? ""}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="vatRegistered"
                defaultChecked={organization.vatRegistered}
                className="size-4 rounded border-input"
              />
              VAT registered (13% VAT on invoices)
            </label>

            <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
              Save settings
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Store link</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Your store address is <span className="font-mono">/store/{organization.slug}</span>.
        </CardContent>
      </Card>
    </div>
  );
}
