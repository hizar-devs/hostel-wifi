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

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Proxy browser calls to /api/* (same origin) to the Flask backend.
  // Returned as an array, so these apply after checking the filesystem.
  async rewrites() {
    if (!backendUrl) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
