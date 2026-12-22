import type { NextConfig } from "next";

// Server-only: BACKEND_URL is read here when `next dev` / `next build` starts
// and is never inlined into browser JavaScript (no NEXT_PUBLIC_ prefix).
const backendUrl = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");

if (backendUrl) {
  // Fail fast on a malformed value instead of producing broken rewrites.
  new URL(backendUrl);
} else {
  console.warn(
    "[HostelNet] BACKEND_URL is not set; /api/* requests will not reach the Flask backend. " +
      "Copy frontend/.env.example to frontend/.env.local."
  );
}

// Browser-only demo for GitHub Pages: a static export with sample data (see src/lib/demo).
const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";

const nextConfig: NextConfig = {
  ...(isDemo
    ? {
        output: "export" as const,
        basePath: process.env.DEMO_BASE_PATH ?? "",
        trailingSlash: true,
        images: { unoptimized: true },
        distDir: ".next-demo", // keep the demo build away from the real app's .next folder
      }
    : {
        // Not supported together with a static export, so the real app only.
        cacheComponents: true,
        partialPrefetching: true,
      }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Proxy browser calls to /api/* (same origin) to the Flask backend. Not used by the static demo.
  ...(isDemo || !backendUrl
    ? {}
    : {
        async rewrites() {
          return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
        },
      }),
};

export default nextConfig;
