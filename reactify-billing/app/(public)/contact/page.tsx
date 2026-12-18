import Link from "next/link";
import type { Metadata } from "next";
import { Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const metadata: Metadata = {
  title: "Contact — Digital Billing System",
  description: "Talk to the Digital Billing System team in Kathmandu about billing, plans or setup.",
};

const DETAILS = [
  { icon: Mail, label: "Email", value: "hello@reactify.np", href: "mailto:hello@reactify.np" },
  { icon: Phone, label: "Phone", value: "+977 98-0000-0000", href: "tel:+9779800000000" },
  { icon: MessageSquare, label: "WhatsApp", value: "+977 98-0000-0000", href: "https://wa.me/9779800000000" },
  { icon: MapPin, label: "Office", value: "New Baneshwor, Kathmandu, Nepal" },
];

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
          Talk to us
        </h1>
        <p className="text-slate-600">
          Ask about setup, VAT, plans or your own domain. We answer in Nepali or
          English.
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {DETAILS.map((detail) => {
            const Icon = detail.icon;
            const body = (
              <div className="flex gap-3 rounded-xl border p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    {detail.label}
                  </p>
                  <p className="text-sm font-medium text-slate-900">{detail.value}</p>
                </div>
              </div>
            );
            return detail.href ? (
              <a key={detail.label} href={detail.href} className="block hover:opacity-90">
                {body}
              </a>
            ) : (
              <div key={detail.label}>{body}</div>
            );
          })}

          <div className="rounded-xl border bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-medium text-slate-900">Office hours</p>
            <p className="mt-1">Sunday to Friday, 10:00 to 18:00 NPT.</p>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="rounded-xl border p-6">
            <h2 className="text-lg font-semibold text-slate-900">Send a message</h2>
            <p className="mt-1 text-sm text-slate-600">
              This form opens your email app with the message ready. It is not
              saved on the server.
            </p>

            <form
              className="mt-5 space-y-4"
              action="mailto:hello@reactify.np"
              method="post"
              encType="text/plain"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" required placeholder="Your name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required placeholder="you@business.np" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="business">Business name</Label>
                <Input id="business" name="business" placeholder="Sunrise Traders" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  name="message"
                  rows={5}
                  required
                  placeholder="Tell us what you need. For example, invoices, stock or an online shop."
                />
              </div>
              <Button type="submit" className="bg-emerald-700 hover:bg-emerald-800">
                Send message
              </Button>
            </form>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            In a hurry?{" "}
            <Link href="/register" className="font-medium text-emerald-700 underline">
              Create a free account
            </Link>{" "}
            and start at once.
          </p>
        </div>
      </div>
    </div>
  );
}
