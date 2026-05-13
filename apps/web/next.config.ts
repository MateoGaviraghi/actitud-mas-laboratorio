import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    typedRoutes: true,
  },
  transpilePackages: [
    '@lab/auth',
    '@lab/config',
    '@lab/db',
    '@lab/domain',
    '@lab/pdf',
    '@lab/validators',
  ],
  serverExternalPackages: ['@react-pdf/renderer', 'postgres'],
};

export default nextConfig;
