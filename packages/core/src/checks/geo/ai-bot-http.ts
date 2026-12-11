import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

const BOTS: { name: string; ua: string }[] = [
  { name: 'GPTBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot' },
  { name: 'OAI-SearchBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot' },
  { name: 'ClaudeBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)' },
  { name: 'PerplexityBot', ua: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)' },
];

export const check: Check = {
  id: 'ai-bot-http', group: 'geo', title: 'AI bots: real HTTP response (WAF/CDN)', weight: 3,
  async run(ctx) {
    const results = await Promise.all(BOTS.map(async (b) => ({ b, r: await ctx.get(ctx.url.toString(), { ua: b.ua, timeoutMs: 15_000 }) })));
    const rows = results.map(({ b, r }) => {
      const challenge = /cf-mitigated|challenge/i.test(JSON.stringify(r.headers)) || /just a moment|attention required|access denied|captcha/i.test(r.text.slice(0, 4000));
      const bad = r.status === 0 || r.status >= 400 || challenge;
      return { name: b.name, status: r.status, bad, challenge, len: r.text.length };
    });
    const ev = rows.map((x) => ({ label: x.name, value: x.status ? `HTTP ${x.status}${x.challenge ? ' (bot challenge page)' : ''}, ${x.len} bytes` : 'no response' }));
    ev.unshift({ label: `baseline (${ctx.device} browser UA)`, value: `HTTP ${ctx.status}` });
    const bad = rows.filter((r) => r.bad);
    if (ctx.status >= 400) return warn('Baseline request already fails; AI-bot test is inconclusive', ev, 'Fix the page status first.', 50);
    if (bad.length) {
      return fail(`${bad.map((b) => b.name).join(', ')} get${bad.length === 1 ? 's' : ''} blocked at the server (HTTP ${bad[0]!.status || 'error'}) even if robots.txt allows them`, ev,
        'Your CDN/WAF (Cloudflare "AI bots" rules, bot-fight mode, rate limits) is blocking AI crawlers. Allowlist them if you want AI visibility.', 10,
        { headline: `${bad[0]!.name} gets ${bad[0]!.status || 'no response'}` });
    }
    return ok('AI crawler user-agents receive the same page as browsers', ev);
  },
};
