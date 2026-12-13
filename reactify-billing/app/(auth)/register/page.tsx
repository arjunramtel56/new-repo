"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { registerBusiness, type AuthResult } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(
    async (_prev: AuthResult, formData: FormData) => registerBusiness(formData),
    {},
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Create your business
        </h1>
        <p className="text-sm text-slate-600">
          Start on the free plan. Change it later.
        </p>
      </div>

      <form action={formAction} className="space-y-6">
        <fieldset className="space-y-4">
          <legend className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
            Your business
          </legend>

          <div className="space-y-2">
            <Label htmlFor="businessName">Business name</Label>
            <Input
              id="businessName"
              name="businessName"
              required
              placeholder="Sunrise Traders"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="businessType">What do you need?</Label>
            <Select name="businessType" defaultValue="BOTH">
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
              <Label htmlFor="panNumber">PAN (optional)</Label>
              <Input id="panNumber" name="panNumber" placeholder="123456789" />
            </div>
            <div className="flex items-end gap-2 pb-2">
              <input
                id="vatRegistered"
                name="vatRegistered"
                type="checkbox"
                className="size-4 rounded border-input"
              />
              <Label htmlFor="vatRegistered" className="font-normal">
                VAT registered (13%)
              </Label>
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-t pt-5">
          <legend className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
            Your login
          </legend>

          <div className="space-y-2">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" name="name" required autoComplete="name" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@business.np"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
            <p className="text-xs text-slate-500">Use 8 characters or more.</p>
          </div>
        </fieldset>

        {state.error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {state.error}
          </p>
        ) : null}

        <Button
          type="submit"
          className="w-full bg-emerald-700 hover:bg-emerald-800"
          disabled={pending}
        >
          {pending ? "Creating…" : "Create business"}
        </Button>

        <p className="text-xs text-slate-500">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline">
            terms of service
          </Link>{" "}
          and the{" "}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </form>

      <div className="rounded-lg border bg-slate-50 p-3 text-sm text-slate-600">
        <p className="flex items-center gap-2 font-medium text-slate-800">
          <CheckCircle2 className="size-4 text-emerald-600" /> Free plan includes
        </p>
        <p className="mt-1">100 invoices a month, 50 products and your own shop.</p>
      </div>

      <p className="text-sm text-slate-600">
        Have an account?{" "}
        <Link href="/login" className="font-medium text-emerald-700 underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
