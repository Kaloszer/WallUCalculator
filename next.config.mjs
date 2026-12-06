/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

const nextConfig = {
  // Fully static SPA: client-side data (lib/storage + lib/api), no server runtime.
  output: 'export',
  images: { unoptimized: true },
  // GitHub Pages serves the site from /WallUCalculator
  basePath: isProd ? '/WallUCalculator' : '',
  trailingSlash: true,
};

export default nextConfig;
