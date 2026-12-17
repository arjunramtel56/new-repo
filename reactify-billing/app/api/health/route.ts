import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Liveness check for Coolify and uptime monitors. It does not query the
// database, so a database outage does not make the container unhealthy.
export async function GET() {
  return NextResponse.json(
    { ok: true, service: "reactify-billing" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
