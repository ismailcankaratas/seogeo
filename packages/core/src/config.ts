/** The ONE place the product name lives. Change it here (and in package.json bin names). */
export const PRODUCT = {
  name: 'seogeo',
  version: '0.1.0',
  tagline: 'Open-source SEO + GEO audit',
  homepage: 'https://github.com/seogeo/seogeo',
  botUrl: 'https://seogeo.ismailcankaratas.com.tr/bot',
} as const;

/** Claude model used by the optional LLM layer. */
export const LLM_MODEL = 'claude-sonnet-5-5';

export const USER_AGENTS = {
  mobile: `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 (compatible; ${PRODUCT.name}/${PRODUCT.version}; +${PRODUCT.botUrl})`,
  desktop: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 (compatible; ${PRODUCT.name}/${PRODUCT.version}; +${PRODUCT.botUrl})`,
} as const;

/** Honest default identity for requests that do not impersonate a specific bot. */
export const BOT_UA = `${PRODUCT.name}/${PRODUCT.version} (+${PRODUCT.botUrl})`;

/** Hard cap on non-render requests (every redirect hop counts) for one audit. Playwright subrequests have their own cap. */
export const MAX_AUDIT_REQUESTS = 40;
