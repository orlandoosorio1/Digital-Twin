import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  devIndicators: false,
  async rewrites() {
    const origin = new URL(process.env.RENEWAL_API_ORIGIN ?? "http://127.0.0.1:8000");
    return [{ source: "/api/v1/:path*", destination: `${origin.origin}/api/v1/:path*` }];
  },
};

export default config;
