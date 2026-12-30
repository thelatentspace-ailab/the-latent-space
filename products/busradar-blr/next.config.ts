import type { NextConfig } from 'next';

const config: NextConfig = {
  // The API reads the same static files the CDN serves, so ship them inside the function too.
  outputFileTracingIncludes: { '/api/buses': ['./public/data/**/*.json'] },
  async headers() {
    return [{ source: '/data/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' }] }];
  },
};
export default config;
