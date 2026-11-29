import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';
const isCapacitor = process.env.CAPACITOR === 'true';

const nextConfig: NextConfig = {
  output: 'export',
  // GitHub Pages: /RoutineChallenger. Local dev & Capacitor: site root (no basePath).
  ...(isGitHubPages &&
    !isCapacitor && {
      basePath: '/RoutineChallenger',
      trailingSlash: true,
    }),
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    '@routine-challenger/types',
    '@routine-challenger/core',
    '@routine-challenger/data',
    '@routine-challenger/store',
    '@routine-challenger/storage',
    '@routine-challenger/ui',
  ],
};

export default nextConfig;
