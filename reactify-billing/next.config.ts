import type { NextConfig } from "next";

// Security headers are on in production only. The dev preview runs inside an
// iframe, and frame blocking would hide every page there.
const isProd = process.env.NODE_ENV === "production";

// Public hosts of the production site. Server Actions accept these origins.
const PRODUCTION_HOSTS = [
  "digitalbillingsystem.reactifysofttech.com.np",
  "www.digitalbillingsystem.reactifysofttech.com.np",
  "reactifysofttech.com.np",
  "www.reactifysofttech.com.np",
];

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://rc-epay.esewa.com.np https://epay.esewa.com.np",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  cacheComponents: false,
  // Keep Prisma and pg as Node packages instead of bundling them.
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg"],
  async headers() {
    if (!isProd) return [];
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // Dev previews run in hosted iframes, so dev needs the hosted origins.
  // Production only trusts the real site hosts.
  allowedDevOrigins: isProd ? [] : ["*.freebuff.site"],
  experimental: {
    serverActions: {
      allowedOrigins: isProd
        ? PRODUCTION_HOSTS
        : ["*.freebuff.site", "localhost:3000", "127.0.0.1:3000"],
    },
  },
  turbopack: {
    // Keep the project folder as the root, also inside Docker (/app).
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
