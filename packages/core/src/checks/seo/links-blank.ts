import type { Check } from '../../types.js';
import { parseLinks } from '../../parsers/links.js';
import { cap, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'links-blank', group: 'seo', title: 'Links: target=_blank without noopener', weight: 0.5,
  async run({ $, url }) {
    const l = parseLinks($, url.toString());
    if (!l.blankNoNoopener.length) return ok('All target="_blank" links are safe');
    return warn(`${l.blankNoNoopener.length} external link(s) open a new tab without rel="noopener"`,
      cap(l.blankNoNoopener.map((x) => ({ label: x.href, value: `rel="${x.rel}"` })), 25),
      'Add rel="noopener noreferrer" (modern browsers imply noopener, older ones do not).', 80);
  },
};
