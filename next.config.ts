import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // IA regroup kept every href stable, so no renames need aliases yet.
  async redirects() {
    return [];
  },
};

export default nextConfig;
