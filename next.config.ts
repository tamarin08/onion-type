import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: { unoptimized: true },
  // PGlite's PostgreSQL WASM and initial database image are runtime assets.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: {
    "/*": ["./work/**/*", "./release/**/*", "./.artifacts/**/*", "./outputs/**/*"],
  },
  outputFileTracingIncludes: {
    "/*": ["./node_modules/@electric-sql/pglite/dist/**/*"],
  },
};

export default nextConfig;
