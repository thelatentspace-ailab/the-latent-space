import type { NextConfig } from 'next';

// "npm run embed" produces a static copy that lives inside another site. Leaving "ts" out of the page extensions
// drops app/api/buses/route.ts from that build; embed/api.ts serves the same endpoint there.
const embed = process.env.EMBED === '1';

const config: NextConfig = {
  ...(embed && { output: 'export', basePath: process.env.NEXT_PUBLIC_BASE_PATH, pageExtensions: ['tsx'], distDir: '.next-embed' }),
  // The API reads the same static files the CDN serves, so ship them inside the function too.
  outputFileTracingIncludes: { '/api/buses': ['./public/data/**/*.json'] },
  ...(!embed && { async headers() {
    return [{ source: '/data/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' }] }];
  } }),
};
export default config;
