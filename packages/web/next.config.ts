import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@seogeo/core', 'cheerio', '@anthropic-ai/sdk', 'playwright'],
  poweredByHeader: false,
  // Always put <title>/<meta> in <head> (not streamed into <body>): audit tools and AI crawlers must see them without JS.
  htmlLimitedBots: /.*/,
  async headers() {
    // Next needs inline scripts for hydration/flight data; JSON-LD is inline too. Report-Only first: no CSP break in prod.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; ');
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: csp },
        ],
      },
    ];
  },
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
