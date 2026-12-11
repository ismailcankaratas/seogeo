import type { Check } from '../../types.js';
import { parseLinks } from '../../parsers/links.js';
import { cap, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'links-empty', group: 'seo', title: 'Links: empty href & anchor text',
  async run({ $, url }) {
    const l = parseLinks($, url.toString());
    const ev = [
      ...l.emptyHref.map((x) => ({ label: 'empty/placeholder href', value: `"${x.href}" text: "${x.text || '(none)'}"` })),
      ...l.emptyAnchor.map((x) => ({ label: 'no anchor text', value: x.href })),
    ];
    if (!ev.length) return ok('No empty hrefs or anchorless links');
    return warn(`${l.emptyHref.length} empty/placeholder href(s), ${l.emptyAnchor.length} link(s) without anchor text`, cap(ev, 30),
      'Give every link a real href and descriptive text (or aria-label for icon links).', Math.max(40, 100 - ev.length * 4));
  },
};
