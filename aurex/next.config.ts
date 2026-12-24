import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Pages are statically rendered, so Next's inline bootstrap cannot carry a
// per-request nonce. Everything else is locked to this origin.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// `npm run export` builds plain files for any static host. Image sizes are then
// written ahead of time by scripts/export.mjs instead of by a server.
const isStatic = process.env.STATIC_EXPORT === "1";
const sizes = { deviceSizes: [640, 828, 1200, 1920], imageSizes: [256, 384] };

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(isStatic && { output: "export" as const, trailingSlash: true }),
  images: isStatic
    ? { ...sizes, qualities: [75, 85], loader: "custom", loaderFile: "./src/lib/static-image-loader.ts" }
    : { ...sizes, qualities: [75, 85], formats: ["image/avif", "image/webp"] },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Static hosts read the same rules from the _headers file that the export writes.
  ...(!isStatic && { headers: async () => [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/hero/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ],
  }),
};

export default nextConfig;
