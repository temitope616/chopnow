import type { NextConfig } from "next";

/**
 * Baseline security headers. A full Content-Security-Policy is added in
 * Phase 12, once the Supabase and Paystack origins are known.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self)" },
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
