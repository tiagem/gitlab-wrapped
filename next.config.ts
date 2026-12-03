import type { NextConfig } from "next";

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
      "*.svg": {
        loaders: [{ loader: "@svgr/webpack", options: { dimensions: false, svgo: false } }],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
