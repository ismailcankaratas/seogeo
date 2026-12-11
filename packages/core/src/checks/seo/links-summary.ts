import type { Check } from '../../types.js';
import { parseLinks } from '../../parsers/links.js';
import { cap, info, warn } from '../helpers.js';

export const check: Check = {
  id: 'links-summary', group: 'seo', title: 'Links: internal vs external',
  async run({ $, url }) {
    const l = parseLinks($, url.toString());
    const ev = [
      { label: 'total <a>', value: String(l.total) }, { label: 'internal', value: String(l.internal.length) },
      { label: 'external', value: String(l.external.length) }, { label: 'mailto/tel/other', value: String(l.other.length) },
      ...cap(l.internal.slice(0, 10).map((x) => ({ label: 'internal sample', value: x.href })), 10),
    ];
    const s = `${l.internal.length} internal, ${l.external.length} external links`;
    if (l.internal.length < 3) return warn(`${s} — very few internal links`, ev, 'Link to related pages so crawlers and users can discover more of your site.', 55);
    return info(s, ev);
  },
};
