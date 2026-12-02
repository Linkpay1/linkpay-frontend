import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
