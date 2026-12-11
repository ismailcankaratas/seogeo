import type { Check } from '../../types.js';
import { groupFor, isPathAllowed, parseRobots } from '../../parsers/robots.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'robots-txt', group: 'tech', title: 'robots.txt', weight: 1.5,
  async run({ robots, url }) {
    if (robots.text === null) return warn(`No valid robots.txt (HTTP ${robots.status ?? 'error'})`, [{ label: 'url', value: robots.url }], 'Create /robots.txt with at least "User-agent: *" and a Sitemap: line.', 50);
    const p = parseRobots(robots.text);
    const path = url.pathname + url.search;
    const verdict = (bot: string) => isPathAllowed(groupFor(p, bot).group, path);
    const star = verdict('*'), g = verdict('googlebot');
    const ev = [
      { label: 'url', value: robots.url }, { label: 'groups', value: String(p.groups.length) },
      { label: 'Sitemap lines', value: p.sitemaps.join(', ') || 'none' },
      { label: `this page for Googlebot`, value: g.allowed ? 'allowed' : `BLOCKED by ${g.rule!.type}: ${g.rule!.path}` },
      { label: `this page for *`, value: star.allowed ? 'allowed' : `blocked by ${star.rule!.type}: ${star.rule!.path}` },
    ];
    if (!g.allowed) return fail('This page is blocked for Googlebot by robots.txt', ev, 'Remove the matching Disallow rule if the page should be indexed.', 0);
    if (!p.sitemaps.length) return warn('robots.txt exists but declares no Sitemap', ev, 'Add "Sitemap: https://your.site/sitemap.xml".', 75);
    return ok('robots.txt present, sitemap declared, page crawlable', ev);
  },
};
