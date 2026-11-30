import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.RENEWAL_STANDALONE === "1" ? "standalone" : undefined,
  agentRules: false,
  poweredByHeader: false,
  devIndicators: false,
  async redirects() {
    // Bookmarked comparisons used the root path before Portfolio became the home page.
    return ["ds", "app", "signed", "hypothetical"].map(key => ({
      source: "/", has: [{ type: "query" as const, key }], destination: "/scenarios/renewal", permanent: false,
    }));
  },
  async rewrites() {
    const origin = new URL(process.env.RENEWAL_API_ORIGIN ?? "http://127.0.0.1:8000");
    return [{ source: "/api/v1/:path*", destination: `${origin.origin}/api/v1/:path*` }];
  },
};

export default config;
