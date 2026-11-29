import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/sidra/:path*",
        destination: "https://user-api.sidra.gold/:path*",
      },
    ];
  },
};

export default nextConfig;