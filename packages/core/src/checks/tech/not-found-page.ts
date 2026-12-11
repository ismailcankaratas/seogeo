import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'not-found-page', group: 'tech', title: '404 page behaviour', weight: 1,
  async run(ctx) {
    const rand = Math.random().toString(36).slice(2, 10);
    const probe = `${ctx.url.origin}/seogeo-404-${rand}`;
    const r = await ctx.get(probe, { timeoutMs: 12_000 });
    const landed = new URL(r.finalUrl);
    const ev = [{ label: 'probe', value: probe }, { label: 'status', value: String(r.status || 'error') }, ...(r.finalUrl !== probe ? [{ label: 'redirected to', value: r.finalUrl }] : [])];
    if (!r.status) return warn('Could not probe a non-existent URL', ev, 'Check availability.', 60);
    if (r.status === 404 || r.status === 410) return ok(`Real ${r.status} for missing pages`, ev);
    if (r.status === 200 && landed.pathname === '/') return fail('Soft 404: missing URLs redirect to the homepage with 200', ev, 'Return a real 404 status for unknown URLs.', 20);
    if (r.status === 200) return fail('Soft 404: missing URLs return 200 OK', ev, 'Configure your server/app to send HTTP 404 for unknown URLs (wastes crawl budget and pollutes the index).', 20);
    return warn(`Missing URL returned ${r.status} instead of 404`, ev, 'Return 404 (or 410) for pages that do not exist.', 55);
  },
};
