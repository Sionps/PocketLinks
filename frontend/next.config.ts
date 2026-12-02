import type { NextConfig } from "next";

// Proxy /api/* to the backend so the browser sees one origin:
// the sameSite=strict refresh cookie keeps working and CORS isn't involved.
const nextConfig: NextConfig = {
  async rewrites() {
    if (!process.env.BACKEND_URL) return [];
    return [{ source: "/api/:path*", destination: `${process.env.BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;
