import type { NextConfig } from "next";

// Static export only: the production host serves plain files with no Node.js runtime.
const nextConfig: NextConfig = {
  output: "export",
  // Emits /route/index.html so Apache/LiteSpeed can serve directory URLs directly.
  trailingSlash: true,
  images: {
    // The Next.js image optimization API needs a server. Images are optimized at build time instead.
    unoptimized: true,
  },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
