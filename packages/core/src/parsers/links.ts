import type { CheerioAPI } from 'cheerio';
import { normalize } from '../util/text.js';

export interface LinkItem { href: string; text: string; rel: string; target: string }
export interface LinksAnalysis {
  total: number;
  internal: LinkItem[];
  external: LinkItem[];
  other: LinkItem[]; // mailto:, tel:, etc
  emptyHref: LinkItem[];
  emptyAnchor: LinkItem[];
  externalDofollow: LinkItem[];
  blankNoNoopener: LinkItem[];
}

const bare = (h: string) => h.replace(/^www\./, '').toLowerCase();

export function parseLinks($: CheerioAPI, base: string): LinksAnalysis {
  const baseUrl = new URL(base);
  const out: LinksAnalysis = { total: 0, internal: [], external: [], other: [], emptyHref: [], emptyAnchor: [], externalDofollow: [], blankNoNoopener: [] };
  $('a').each((_, el) => {
    const $a = $(el);
    const rawHref = ($a.attr('href') ?? '').trim();
    const text = normalize($a.text());
    const hasLabel = text || $a.find('img[alt]').filter((_, i) => !!$(i).attr('alt')?.trim()).length || $a.attr('aria-label') || $a.attr('title') || $a.find('svg title').length;
    const item: LinkItem = { href: rawHref, text, rel: ($a.attr('rel') ?? '').toLowerCase(), target: ($a.attr('target') ?? '').toLowerCase() };
    out.total++;
    if (!rawHref || rawHref === '#' || /^javascript:/i.test(rawHref)) { out.emptyHref.push(item); return; }
    if (!hasLabel) out.emptyAnchor.push({ ...item, href: safeResolve(rawHref, baseUrl) });
    if (/^(mailto|tel|sms|whatsapp):/i.test(rawHref)) { out.other.push(item); return; }
    if (rawHref.startsWith('#')) return;
    let u: URL;
    try { u = new URL(rawHref, baseUrl); } catch { out.emptyHref.push(item); return; }
    if (!/^https?:$/.test(u.protocol)) { out.other.push(item); return; }
    item.href = u.toString();
    if (bare(u.hostname) === bare(baseUrl.hostname)) { out.internal.push(item); return; }
    out.external.push(item);
    if (!/\b(nofollow|ugc|sponsored)\b/.test(item.rel)) out.externalDofollow.push(item);
    if (item.target === '_blank' && !/\b(noopener|noreferrer)\b/.test(item.rel)) out.blankNoNoopener.push(item);
  });
  return out;
}

function safeResolve(h: string, base: URL) { try { return new URL(h, base).toString(); } catch { return h; } }
