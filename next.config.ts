import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy. Next.js streams inline scripts and styles, so those
 * need 'unsafe-inline' (a nonce would make every page dynamic). Payments use
 * Paystack's hosted page (a normal redirect), so no Paystack script loads here.
 * vercel.live is the Vercel preview toolbar.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://vercel.live https://vercel.com",
  "font-src 'self' data: https://vercel.live",
  `connect-src 'self' https://vercel.live wss://ws-us3.pusher.com${dev ? " ws:" : ""}`,
  "frame-src https://vercel.live",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Validate instant navigation only where a segment opts in with
    // `export const instant = true` (public pages). Signed-in areas render per request.
    instantInsights: { validationLevel: "manual-warning" },
    // Image uploads go through Server Actions. Vercel caps request bodies at
    // 4.5 MB, so images are limited to 4 MB (checked again in lib/storage.ts).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  poweredByHeader: false,
  images: {
    // Uploaded restaurant and food photos (Vercel Blob).
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  // typedRoutes is enabled in Phase 12, once every linked route exists.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Category pages live on Explore with the category pre-selected.
    return [{ source: "/categories/:slug", destination: "/explore?category=:slug", permanent: true }];
  },
};

export default nextConfig;
