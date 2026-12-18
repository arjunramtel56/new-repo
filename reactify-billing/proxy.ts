import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";

// Next.js 16 proxy (same role as middleware.ts).
// 1. Multi-tenant routing: shop.example.com -> /store/shop
// 2. Fast session cookie check. Real role checks run in layouts.

// Host names that belong to the app, not to a shop.
const RESERVED_SUBDOMAINS = new Set(["www", "app", "admin", "api", "dashboard"]);
// Paths that never belong to a storefront.
const APP_PATHS = ["/dashboard", "/admin", "/api", "/login", "/register", "/invite", "/store"];

function rootDomain() {
  return process.env.NEXT_PUBLIC_ROOT_DOMAIN?.toLowerCase().replace(/:\d+$/, "") ?? null;
}

function storeSlugForHost(host: string) {
  const root = rootDomain();
  if (!root) return null;

  const hostname = host.toLowerCase().split(":")[0];
  if (hostname === root || !hostname.endsWith(`.${root}`)) return null;

  const sub = hostname.slice(0, -(root.length + 1));
  if (!sub || sub.includes(".") || RESERVED_SUBDOMAINS.has(sub)) return null;
  return sub;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") ?? "";

  // Send the bare domain to www in production, so there is one login host.
  const root = rootDomain();
  const hostname = host.toLowerCase().split(":")[0];
  if (
    process.env.NODE_ENV === "production" &&
    root &&
    root.includes(".") &&
    hostname === root
  ) {
    return NextResponse.redirect(
      new URL(`https://www.${root}${pathname}${search}`),
      308,
    );
  }

  const slug = storeSlugForHost(host);
  if (slug && !APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = new URL(`/store/${slug}${pathname === "/" ? "" : pathname}${search}`, request.url);
    return NextResponse.rewrite(url);
  }

  const sessionCookie = getSessionCookie(request);
  const needsAuth =
    pathname.startsWith("/dashboard") || pathname.startsWith("/admin");

  if (!sessionCookie && needsAuth) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Do not send a cookie holder away from /login or /register here. A stale
  // cookie is not a valid session. The login page and dashboard layout check
  // the real session, so stale cookies cannot cause a redirect loop.

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
