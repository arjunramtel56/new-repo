import type { NextConfig } from "next";

// Security headers are on in production only. The dev preview runs inside an
// iframe, and frame blocking would hide every page there.
const isProd = process.env.NODE_ENV === "production";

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
  async headers() {
    if (!isProd) return [];
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  allowedDevOrigins: ["*.freebuff.site"],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "*.freebuff.site",
        "pv-db58c9b20869-a37l-23593264-2042-42d1-ac90-676fe3cf6c99.freebuff.site",
        "localhost:3000",
        "127.0.0.1:3000",
      ],
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
