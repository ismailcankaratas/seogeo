import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

const norm = (u: string) => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}${x.search}`; } catch { return u; } };

export const check: Check = {
  id: 'canonical', group: 'seo', title: 'Canonical URL', weight: 2,
  async run({ $, url }) {
    const hrefs = $('link[rel="canonical" i]').map((_, e) => $(e).attr('href')?.trim() ?? '').get();
    if (!hrefs.length) return warn('No canonical link', [{ label: 'page URL', value: url.toString() }], 'Add <link rel="canonical" href="…"> pointing to the preferred URL.', 55);
    if (hrefs.length > 1) return fail('Multiple canonical links', hrefs.map((h) => ({ label: 'canonical', value: h })), 'Keep exactly one canonical link.', 30);
    const href = hrefs[0]!;
    const abs = new URL(href || '/', url).toString();
    const ev = [{ label: 'canonical', value: abs }, { label: 'page URL', value: url.toString() }];
    if (!/^https?:\/\//i.test(href)) return warn('Canonical is relative', ev, 'Use an absolute URL in the canonical tag.', 70);
    if (norm(abs) !== norm(url.toString())) return warn('Canonical points to a different URL', ev, 'Confirm this is intentional — this page will be treated as a duplicate of the canonical.', 60);
    return ok('Self-referencing canonical', ev);
  },
};
