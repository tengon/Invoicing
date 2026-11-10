import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Menghasilkan .next/standalone (server.js + node_modules minimal) untuk dibundel ke aplikasi desktop (Electron).
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
