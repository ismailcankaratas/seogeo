/** The ONE place the product name lives. Change it here (and in package.json bin names). */
export const PRODUCT = {
  name: 'seogeo',
  version: '0.1.0',
  tagline: 'Open-source SEO + GEO audit',
  homepage: 'https://github.com/seogeo/seogeo',
} as const;

/** Claude model used by the optional LLM layer. */
export const LLM_MODEL = 'claude-sonnet-5-5';

export const USER_AGENTS = {
  mobile: `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 (compatible; ${PRODUCT.name}/${PRODUCT.version})`,
  desktop: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 (compatible; ${PRODUCT.name}/${PRODUCT.version})`,
} as const;
