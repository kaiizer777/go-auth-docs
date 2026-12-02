import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Old top-level URLs kept alive after IA normalize; merged pages stay bookmarkable.
  async redirects() {
    return [
      {
        source: "/docs/oauth-extended",
        destination: "/docs/oauth",
        permanent: true,
      },
      {
        source: "/quickstart",
        destination: "/docs/quickstart",
        permanent: true,
      },
      {
        source: "/configuration",
        destination: "/docs/configuration",
        permanent: true,
      },
      {
        source: "/docs/endpoints",
        destination: "/docs/endpoints/core",
        permanent: true,
      },
      {
        source: "/docs/api-reference",
        destination: "/docs/api-reference/core",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
