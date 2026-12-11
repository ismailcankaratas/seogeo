import type { Check } from '../../types.js';
import { parseLinks } from '../../parsers/links.js';
import { cap, info } from '../helpers.js';

export const check: Check = {
  id: 'links-external', group: 'seo', title: 'Links: external dofollow',
  async run({ $, url }) {
    const l = parseLinks($, url.toString());
    if (!l.external.length) return info('No external links');
    return info(`${l.externalDofollow.length} of ${l.external.length} external links are dofollow`,
      cap(l.externalDofollow.map((x) => ({ label: x.href, value: x.text || '(no text)' })), 30));
  },
};
