import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'sitemap', group: 'tech', title: 'XML sitemap', weight: 1,
  async run({ sitemap: s }) {
    const ev = [{ label: 'url', value: s.url ?? '?' }, { label: 'HTTP status', value: String(s.status ?? 'unreachable') }, { label: 'declared in robots.txt', value: s.declaredInRobots ? 'yes' : 'no' }];
    if (s.status !== 200) return fail('Sitemap not reachable', ev, 'Publish /sitemap.xml and reference it from robots.txt.', 20);
    if (s.kind === 'unknown' || !s.urlCount) return warn('Sitemap responded but contains no URLs', ev, 'Make sure the sitemap is valid XML with <url><loc> or <sitemap><loc> entries.', 40);
    ev.push({ label: s.kind === 'index' ? 'child sitemaps' : 'URLs', value: String(s.urlCount) }, ...s.sample.map((x) => ({ label: 'sample', value: x })));
    return ok(`${s.kind === 'index' ? 'Sitemap index' : 'Sitemap'} with ${s.urlCount} ${s.kind === 'index' ? 'sitemaps' : 'URLs'}`, ev);
  },
};
