import type { Lang } from './i18n';

export const tone = (n: number | null) => (n === null ? 'tone-na' : n >= 80 ? 'tone-good' : n >= 50 ? 'tone-warn' : 'tone-bad');
export const hostOf = (url: string) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };
/** Turkish writes the percent sign first: %23. */
export const pctText = (lang: Lang, n: number) => (lang === 'tr' ? `%${n}` : `${n}%`);
/** "lethiring.com" -> ["lethiring", ".com"] for the two-tone heading. */
export function splitHost(host: string): [string, string] {
  const i = host.lastIndexOf('.');
  return i > 0 ? [host.slice(0, i), host.slice(i)] : [host, ''];
}
