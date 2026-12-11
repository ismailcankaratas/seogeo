import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'meta-robots', group: 'seo', title: 'Meta robots & X-Robots-Tag', weight: 2,
  async run({ $, headers }) {
    const metas = $('meta[name="robots" i], meta[name="googlebot" i]').map((_, e) => ({ name: $(e).attr('name')!.toLowerCase(), content: ($(e).attr('content') ?? '').toLowerCase() })).get();
    const header = (headers['x-robots-tag'] ?? '').toLowerCase();
    const ev = [...metas.map((m) => ({ label: `meta ${m.name}`, value: m.content })), ...(header ? [{ label: 'X-Robots-Tag header', value: header }] : [])];
    const all = [...metas.map((m) => m.content), header].join(',');
    if (/\bnoindex\b|\bnone\b/.test(all)) return fail('Page is set to noindex — it will not appear in search results', ev, 'Remove noindex from the meta robots tag / X-Robots-Tag header if this page should rank.', 0, { headline: 'noindex' });
    if (/\bnofollow\b/.test(all)) return warn('Page is nofollow — links on it pass no signals', ev, 'Remove nofollow unless intentional.', 65);
    return ok(ev.length ? 'Indexable and followable' : 'No restrictive robots directives (indexable by default)', ev);
  },
};
