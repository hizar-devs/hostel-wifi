import type { NextConfig } from "next";

// Set STATIC_EXPORT=1 to build a static site (used for GitHub Pages).
// PAGES_BASE_PATH is the sub-path the site is served from, e.g. /hostel-wifi.
const isStaticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        basePath: process.env.PAGES_BASE_PATH ?? "",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        // Not supported with static export.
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
};

export default nextConfig;
