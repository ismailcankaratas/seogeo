import type { Check } from '../../types.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'llms-txt', group: 'geo', title: 'llms.txt / llms-full.txt', weight: 0.5,
  async run(ctx) {
    const [a, b] = await Promise.all(['llms.txt', 'llms-full.txt'].map((f) => ctx.get(`${ctx.url.origin}/${f}`, { timeoutMs: 10_000 })));
    const valid = (r: typeof a) => r.status === 200 && !/^\s*<(!doctype|html)/i.test(r.text);
    const ev = [
      { label: '/llms.txt', value: valid(a!) ? `found (${a!.text.length} bytes)` : `not found (HTTP ${a!.status || 'error'})` },
      { label: '/llms-full.txt', value: valid(b!) ? `found (${b!.text.length} bytes)` : `not found (HTTP ${b!.status || 'error'})` },
    ];
    if (!valid(a!)) return warn('No llms.txt', ev,
      'Optional: publish /llms.txt (H1 title, > summary, then markdown links to key pages). Be aware that no major AI provider has confirmed that it reads llms.txt — treat it as a cheap bet, not a ranking factor.', 70);
    const t = a!.text;
    const issues: string[] = [];
    if (!/^\s*#\s+\S/.test(t)) issues.push('does not start with an H1 title');
    if (!/^>\s+\S/m.test(t)) issues.push('no "> summary" blockquote');
    const links = t.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) ?? [];
    if (!links.length) issues.push('no markdown links');
    ev.push({ label: 'markdown links', value: String(links.length) }, { label: 'first lines', value: t.split('\n').slice(0, 4).join(' ⏎ ').slice(0, 200) });
    return issues.length ? warn(`llms.txt present but ${issues.join(', ')}`, ev, 'Follow the llmstxt.org format: "# Title", "> summary", then sections of "- [Page](url): description".', 70) : ok(`llms.txt is valid (${links.length} links)${valid(b!) ? ' + llms-full.txt' : ''}`, ev);
  },
};
