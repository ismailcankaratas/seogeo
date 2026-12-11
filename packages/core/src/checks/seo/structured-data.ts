import type { Check } from '../../types.js';
import { parseJsonLd } from '../../parsers/jsonld.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'structured-data', group: 'seo', title: 'Structured data (schema.org)', weight: 1.5,
  async run({ $ }) {
    const j = parseJsonLd($);
    const micro = $('[itemtype]').map((_, e) => $(e).attr('itemtype')!.split('/').pop()!).get();
    const rdfa = $('[typeof]').map((_, e) => $(e).attr('typeof')!).get();
    const ev = [
      ...j.types.map((t) => ({ label: 'JSON-LD', value: t })),
      ...[...new Set(micro)].map((t) => ({ label: 'Microdata', value: t })),
      ...[...new Set(rdfa)].map((t) => ({ label: 'RDFa', value: t })),
      ...j.errors.map((e) => ({ label: 'PARSE ERROR', value: e })),
    ];
    if (j.errors.length) return fail(`${j.errors.length} JSON-LD block(s) fail to parse`, ev, 'Fix the JSON syntax — invalid blocks are ignored by Google and AI parsers.', 25);
    if (!j.types.length && !micro.length && !rdfa.length) return warn('No structured data found', [], 'Add JSON-LD (Organization, WebSite, Article, Product, FAQPage…) — it is the clearest signal for search and AI engines.', 35);
    return ok(`Found: ${[...new Set([...j.types, ...micro, ...rdfa])].join(', ')}`, ev);
  },
};
