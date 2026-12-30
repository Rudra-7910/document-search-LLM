import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The browser uses one origin for Google sign-in, cookies and API requests.
  async rewrites() {
    const server = process.env.API_URL || "http://localhost:3000";
    return [{ source: "/api/:path*", destination: `${server}/api/:path*` }];
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
