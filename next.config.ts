import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // /docs/oauth-extended merged into /docs/oauth; keep the old URL alive.
  async redirects() {
    return [
      {
        source: "/docs/oauth-extended",
        destination: "/docs/oauth",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
