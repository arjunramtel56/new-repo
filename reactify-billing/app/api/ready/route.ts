import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// Readiness check for operators and uptime monitors. It tests the database
// connection, unlike /api/health which only shows the server is alive.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, database: "up" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, database: "down" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
