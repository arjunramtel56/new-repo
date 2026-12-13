import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-white px-6 text-center">
      <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold text-white">
        R
      </span>
      <p className="mt-6 text-sm font-medium uppercase tracking-wide text-emerald-700">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        This page does not exist
      </h1>
      <p className="mt-2 max-w-md text-slate-600">
        The link may be old, or the page may have moved. The home page and your
        dashboard are still here.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild className="bg-emerald-700 hover:bg-emerald-800">
          <Link href="/">Go to home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
