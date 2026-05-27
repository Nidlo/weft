import type { NextConfig } from "next";
import withPWAInit from "next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  fallbacks: {
    document: "/offline",
  },
});

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  images: {
    // Custom loader so ImageKit URLs skip Vercel's image optimizer (which
    // would re-fetch + re-encode an already-sized CDN asset for an extra
    // serverless hop). See `src/lib/imagekit-loader.ts` for the trade-off.
    loader: "custom",
    loaderFile: "./src/lib/imagekit-loader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
    // Auto-rewrite `import { Foo } from "<lib>"` into deep imports so we
    // don't ship the full barrel. Big win for libs with many named exports
    // - lucide alone has hundreds.
    optimizePackageImports: ["lucide-react", "motion", "date-fns"],
  },
};

export default withPWA(nextConfig);
