import type { NextConfig } from "next";

// Proxy /api/* to the backend so the browser sees one origin:
// the session cookie belongs to the frontend and CORS isn't involved.
// `next dev` falls back to the local backend; builds must set BACKEND_URL.
const backend =
  process.env.BACKEND_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:4000" : undefined);

const nextConfig: NextConfig = {
  output: "standalone", // small self-contained server for the Docker image; Vercel ignores it
  async rewrites() {
    if (!backend) return [];
    return [
      // First match wins. Better Auth needs the public path unchanged.
      { source: "/api/auth/:path*", destination: `${backend}/api/auth/:path*` },
      { source: "/api/:path*", destination: `${backend}/:path*` },
    ];
  },
};

export default nextConfig;
