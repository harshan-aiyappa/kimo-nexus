import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // One timestamp inlined into server and client bundles alike, so build-time-derived copy
  // (years of experience) renders identically on both sides — no hydration mismatch.
  env: { KN_BUILD_TS: String(Date.now()) },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [320, 400, 560, 640, 760, 900, 1024, 1200, 1320],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 320, 560, 640, 1280],
    minimumCacheTTL: 60,
  },
  // PostHog first-party proxy: /ingest/* → PostHog, so ad-blockers don't drop analytics.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");
    const assets = host.replace("://us.i.", "://us-assets.i.").replace("://eu.i.", "://eu-assets.i.");
    return [
      { source: "/ingest/static/:path*", destination: `${assets}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `${assets}/array/:path*` },
      { source: "/ingest/:path*", destination: `${host}/:path*` },
    ];
  },
};

export default nextConfig;
