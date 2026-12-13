import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.camara.leg.br",
        pathname: "/internet/deputado/**",
      },
    ],
  },
  // Server rendering reads the archive snapshot from disk, so the files must
  // ship inside every serverless function, not only on the CDN.
  outputFileTracingIncludes: {
    "/**": ["./public/archive-data/**/*"],
  },
};

export default nextConfig;
