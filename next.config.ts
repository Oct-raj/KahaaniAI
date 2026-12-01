import type { NextConfig } from "next";

// Two build modes:
// - Default (server) build: `npm run build` — full Next.js app with the
//   /api/chat and /api/status routes, for Vercel or any Node host.
// - Static export for GitHub Pages: `NEXT_PUBLIC_STATIC_EXPORT=1 npm run build`
//   — emits a fully static site into out/, served under the /KahaaniAI
//   project path. There is no server in this mode, so the client runs the
//   local story engine directly (see lib/mode.ts).
const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

const nextConfig: NextConfig = isStaticExport
  ? {
      reactStrictMode: true,
      output: "export",
      basePath: "/KahaaniAI",
      assetPrefix: "/KahaaniAI",
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {
      reactStrictMode: true,
    };

export default nextConfig;
