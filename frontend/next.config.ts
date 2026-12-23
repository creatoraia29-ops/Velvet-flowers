import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { outputFileTracingRoot: path.join(__dirname, '..') }),
  images: {
    unoptimized: true,
  },
  transpilePackages: ['three'],
};

export default nextConfig;
