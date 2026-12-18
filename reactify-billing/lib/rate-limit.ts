import { headers } from "next/headers";
import { prisma } from "./db";

// Fixed-window rate limit on the `rate_limit` table.
// A database problem must never lock a real user out, so errors fail open.

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  try {
    const existing = await prisma.rateLimit.findUnique({ where: { key } });

    if (!existing || now - Number(existing.lastRequest) >= windowMs) {
      await prisma.rateLimit.upsert({
        where: { key },
        create: { id: key, key, count: 1, lastRequest: BigInt(now) },
        update: { count: 1, lastRequest: BigInt(now) },
      });
      return { ok: true };
    }

    if (existing.count >= limit) {
      const left = windowMs - (now - Number(existing.lastRequest));
      return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil(left / 1000)) };
    }

    // Keep lastRequest as the window start, so the window does not slide.
    await prisma.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function clientIp() {
  const list = await headers();
  // Platform headers are set by the host edge. The reverse proxy must overwrite
  // X-Forwarded-For; otherwise a direct client can send a false value.
  const platform =
    list.get("x-vercel-forwarded-for") ??
    list.get("cf-connecting-ip") ??
    list.get("x-real-ip");
  if (platform) return platform.split(",")[0].trim();
  const forwarded = list.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

export function waitText(seconds: number) {
  const minutes = Math.ceil(seconds / 60);
  if (seconds < 60) return `Try again in ${seconds} seconds.`;
  return `Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
