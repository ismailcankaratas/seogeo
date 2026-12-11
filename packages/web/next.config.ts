import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@seogeo/core', 'cheerio', '@anthropic-ai/sdk', 'playwright'],
  poweredByHeader: false,
  webpack(cfg, { isServer }) {
    // @seogeo/core is a symlinked workspace package, so Next bundles it despite serverExternalPackages.
    // Bundled, its optional `import('playwright')` can never resolve. Loading it natively at runtime
    // (from its real path) lets Playwright work whenever it is installed next to core.
    if (isServer) {
      const prev = Array.isArray(cfg.externals) ? cfg.externals : cfg.externals ? [cfg.externals] : [];
      cfg.externals = [...prev, { '@seogeo/core': 'import @seogeo/core' }];
    }
    return cfg;
  },
};
export default config;
