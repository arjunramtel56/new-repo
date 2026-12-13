import Link from "next/link";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in — Reactify Billing System",
  description: "Log in to your billing, POS and storefront workspace.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Log in
        </h1>
        <p className="text-sm text-slate-600">
          Welcome back. Enter your account details.
        </p>
      </div>

      <LoginForm next={next ?? ""} />

      <p className="text-sm text-slate-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-emerald-700 underline">
          Create a business account
        </Link>
      </p>
    </div>
  );
}
