import type { Lang } from './i18n';

/** Canonical origin. SITE_URL (runtime) wins, then the older NEXT_PUBLIC_SITE_URL, then production. */
export const SITE_URL = (process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'https://seogeo.ismailcankaratas.com.tr').replace(/\/+$/, '');
export const GITHUB = 'https://github.com/ismailcankaratas/seogeo';
export const AUTHOR = { name: 'İsmail Can Karataş', url: 'https://ismailcankaratas.com.tr', sameAs: ['https://github.com/ismailcankaratas', 'https://www.linkedin.com/in/ismailcankaratas/'] };
export const homePath = (lang: Lang) => (lang === 'en' ? '/?lang=en' : '/');
