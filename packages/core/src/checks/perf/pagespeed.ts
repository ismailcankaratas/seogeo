import type { Check } from '../../types.js';
import { fail, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'pagespeed', group: 'perf', title: 'Google PageSpeed Insights', weight: 3,
  async run(ctx) {
    const key = ctx.env.PAGESPEED_API_KEY;
    const qs = new URLSearchParams({ url: ctx.url.toString(), strategy: ctx.device });
    for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) qs.append('category', c);
    if (key) qs.set('key', key);
    const res = await ctx.get(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs}`, { timeoutMs: 90_000 });
    if (res.status !== 200) {
      const why = res.status === 429 ? 'rate-limited (set PAGESPEED_API_KEY for more quota)' : `HTTP ${res.status || res.error}`;
      return info(`PageSpeed skipped: ${why}`);
    }
    let d: any;
    try { d = JSON.parse(res.text); } catch { return info('PageSpeed skipped: unreadable response'); }
    const cat = d.lighthouseResult?.categories ?? {};
    const aud = d.lighthouseResult?.audits ?? {};
    const sc = (k: string) => (cat[k]?.score != null ? Math.round(cat[k].score * 100) : null);
    const perf = sc('performance');
    const ev = [
      { label: 'Performance', value: String(perf) }, { label: 'Accessibility', value: String(sc('accessibility')) },
      { label: 'Best practices', value: String(sc('best-practices')) }, { label: 'SEO', value: String(sc('seo')) },
      { label: 'LCP', value: aud['largest-contentful-paint']?.displayValue ?? '?' },
      { label: 'CLS', value: aud['cumulative-layout-shift']?.displayValue ?? '?' },
      { label: 'TBT', value: aud['total-blocking-time']?.displayValue ?? '?' },
      { label: 'strategy', value: ctx.device },
    ];
    if (perf === null) return info('PageSpeed returned no performance score', ev);
    const s = `Performance ${perf}, SEO ${sc('seo')}, A11y ${sc('accessibility')}, LCP ${aud['largest-contentful-paint']?.displayValue ?? '?'}`;
    const fix = 'Open the Lighthouse opportunities: compress images, defer JS, reduce render-blocking resources.';
    if (perf >= 90) return ok(s, ev);
    return (perf >= 50 ? warn : fail)(s, ev, fix, perf);
  },
};
