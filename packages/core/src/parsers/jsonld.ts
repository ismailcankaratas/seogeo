import type { CheerioAPI } from 'cheerio';

export interface JsonLdResult {
  /** Flattened entities (handles @graph and arrays). */
  items: Record<string, any>[];
  types: string[];
  errors: string[];
  blocks: number;
}

export function parseJsonLd($: CheerioAPI): JsonLdResult {
  const items: Record<string, any>[] = [];
  const errors: string[] = [];
  let blocks = 0;
  $('script[type="application/ld+json"]').each((i, el) => {
    blocks++;
    const raw = $(el).contents().text().trim();
    try {
      const data = JSON.parse(raw);
      collect(data, items);
    } catch (e) {
      errors.push(`Block #${i + 1}: ${(e as Error).message} — starts with "${raw.slice(0, 60).replace(/\s+/g, ' ')}"`);
    }
  });
  const types = [...new Set(items.flatMap((it) => [it['@type']].flat().filter(Boolean).map(String)))];
  return { items, types, errors, blocks };
}

function collect(node: any, out: Record<string, any>[]) {
  if (Array.isArray(node)) return node.forEach((n) => collect(n, out));
  if (node && typeof node === 'object') {
    if (node['@type']) out.push(node);
    if (node['@graph']) collect(node['@graph'], out);
  }
}

export const typesOf = (it: Record<string, any>): string[] => [it['@type']].flat().filter(Boolean).map(String);
