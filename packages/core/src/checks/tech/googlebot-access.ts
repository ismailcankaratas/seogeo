import type { Check } from '../../types.js';
import { groupFor, isPathAllowed, parseRobots } from '../../parsers/robots.js';
import { fail, ok, warn } from '../helpers.js';

const GOOGLEBOT = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

export const check: Check = {
  id: 'googlebot-access', group: 'tech', title: 'Googlebot accessibility', weight: 2,
  async run(ctx) {
    const issues: string[] = [];
    const ev: { label: string; value: string }[] = [];
    const res = await ctx.get(ctx.url.toString(), { ua: GOOGLEBOT, timeoutMs: 15_000 });
    ev.push({ label: 'status as Googlebot', value: String(res.status || res.error) });
    if (!res.status || res.status >= 400) issues.push(`Googlebot gets HTTP ${res.status || 'error'}`);
    if (ctx.robots.text) {
      const p = parseRobots(ctx.robots.text);
      const a = isPathAllowed(groupFor(p, 'googlebot').group, ctx.url.pathname + ctx.url.search);
      ev.push({ label: 'robots.txt', value: a.allowed ? 'allowed' : `blocked by ${a.rule!.path}` });
      if (!a.allowed) issues.push('robots.txt blocks Googlebot');
    }
    const robotsMeta = (ctx.$('meta[name="robots" i], meta[name="googlebot" i]').map((_, e) => ctx.$(e).attr('content') ?? '').get().join(',') + ',' + (ctx.headers['x-robots-tag'] ?? '')).toLowerCase();
    if (/noindex/.test(robotsMeta)) { issues.push('noindex directive present'); ev.push({ label: 'noindex', value: robotsMeta }); }
    const canon = ctx.$('link[rel="canonical" i]').attr('href');
    if (canon) {
      const c = new URL(canon, ctx.url);
      const same = c.hostname.replace(/^www\./, '') === ctx.url.hostname.replace(/^www\./, '') && c.pathname.replace(/\/$/, '') === ctx.url.pathname.replace(/\/$/, '');
      ev.push({ label: 'canonical', value: c.toString() });
      if (!same) issues.push('canonical points elsewhere');
      if (!same && /noindex/.test(robotsMeta)) issues.push('noindex + canonical conflict');
    }
    if (res.status && ctx.status !== res.status) issues.push(`status differs by UA (${ctx.status} for us, ${res.status} for Googlebot) — possible cloaking/WAF rule`);
    if (!issues.length) return ok('Googlebot can fetch and index this page', ev);
    const hard = issues.some((i) => /HTTP|blocks|noindex/.test(i));
    return (hard ? fail : warn)(issues.join('; '), ev, 'Resolve the conflicts above so Google can crawl and index the page.', hard ? 15 : 60);
  },
};
