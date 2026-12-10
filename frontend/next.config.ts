import type { NextConfig } from 'next';

// The browser only ever talks to /api on its own origin; Next forwards it to the NestJS server.
// That keeps the login cookie first-party and means no CORS setup is needed in production.
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;
