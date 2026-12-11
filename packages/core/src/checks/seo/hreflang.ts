import type { Check } from '../../types.js';
import { info, ok, warn } from '../helpers.js';

const VALID = /^(x-default|[a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?)$/i;

export const check: Check = {
  id: 'hreflang', group: 'seo', title: 'hreflang', weight: 0.5,
  async run({ $, url }) {
    const links = $('link[rel="alternate" i][hreflang]').map((_, e) => ({ lang: $(e).attr('hreflang')!.trim(), href: new URL($(e).attr('href') ?? '/', url).toString() })).get();
    if (!links.length) return info('No hreflang annotations (fine for single-language sites)');
    const ev = links.map((l) => ({ label: l.lang, value: l.href }));
    const problems: string[] = [];
    if (!links.some((l) => l.lang.toLowerCase() === 'x-default')) problems.push('missing x-default');
    const bad = links.filter((l) => !VALID.test(l.lang)).map((l) => l.lang);
    if (bad.length) problems.push(`invalid codes: ${bad.join(', ')}`);
    const strip = (u: string) => u.replace(/\/$/, '');
    if (!links.some((l) => strip(l.href) === strip(url.toString()))) problems.push('no self-referencing entry');
    if (problems.length) return warn(`hreflang issues: ${problems.join('; ')}`, ev, 'Add x-default, valid ISO codes, and a self-referencing entry.', 60);
    return ok(`${links.length} hreflang entries incl. x-default and self-reference`, ev);
  },
};
