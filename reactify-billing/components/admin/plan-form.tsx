import { paisaToInput } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Plan } from "@/lib/generated/prisma/client";

export function PlanForm({
  action,
  plan,
}: {
  action: (formData: FormData) => Promise<void>;
  plan?: Plan;
}) {
  return (
    <form action={action} className="space-y-4">
      {plan ? <input type="hidden" name="id" value={plan.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" defaultValue={plan?.name ?? ""} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <Input id="slug" name="slug" defaultValue={plan?.slug ?? ""} required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" defaultValue={plan?.description ?? ""} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="price">Price (NPR)</Label>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            defaultValue={plan ? paisaToInput(plan.pricePaisa) : "0.00"}
          />
        </div>
        <div className="space-y-2">
          <Label>Interval</Label>
          <Select name="interval" defaultValue={plan?.interval ?? "MONTH"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MONTH">Monthly</SelectItem>
              <SelectItem value="YEAR">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sortOrder">Sort order</Label>
          <Input
            id="sortOrder"
            name="sortOrder"
            type="number"
            defaultValue={plan?.sortOrder ?? 0}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { name: "maxStaff", label: "Max staff", value: plan?.maxStaff ?? 1 },
          { name: "maxProducts", label: "Max products", value: plan?.maxProducts ?? 20 },
          { name: "maxCustomers", label: "Max customers", value: plan?.maxCustomers ?? 50 },
          {
            name: "maxInvoicesPerMonth",
            label: "Invoices / month",
            value: plan?.maxInvoicesPerMonth ?? 20,
          },
        ].map((field) => (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            <Input
              id={field.name}
              name={field.name}
              type="number"
              min="0"
              defaultValue={field.value}
            />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="features">Features (one per line)</Label>
        <Textarea
          id="features"
          name="features"
          rows={4}
          defaultValue={plan?.featureList.join("\n") ?? ""}
        />
      </div>

      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="allowBilling"
            defaultChecked={plan?.allowBilling ?? true}
            className="size-4 rounded border-input"
          />
          Allow billing
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="allowEcommerce"
            defaultChecked={plan?.allowEcommerce ?? false}
            className="size-4 rounded border-input"
          />
          Allow e-commerce
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={plan?.isActive ?? true}
            className="size-4 rounded border-input"
          />
          Plan is active (visible on the pricing page)
        </label>
      </div>

      <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
        Save plan
      </Button>
    </form>
  );
}
