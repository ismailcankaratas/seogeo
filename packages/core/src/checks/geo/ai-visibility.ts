import type { Check } from '../../types.js';
import { askClaude, extractJson, hasLlm } from '../../llm.js';
import { mainText } from '../../util/text.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'ai-visibility', group: 'geo', title: 'AI visibility probe (single-model estimate)', weight: 0,
  async run(ctx) {
    if (!hasLlm(ctx.env)) return info('Skipped — set ANTHROPIC_API_KEY to enable the AI visibility probe');
    const text = mainText(ctx.html).slice(0, 6000);
    try {
      const plan = extractJson(await askClaude(ctx.env, `From this page (${ctx.url}) infer the brand name, its product category and market/language. Then write 5 realistic questions a buyer would ask an AI assistant when looking for this kind of product/service WITHOUT naming the brand. Write the questions in the page's language.
Return ONLY JSON: {"brand":"","category":"","questions":["","","","",""]}
PAGE TEXT:
${text}`, 700));
      const brand: string = String(plan.brand ?? '').trim();
      const questions: string[] = (plan.questions ?? []).slice(0, 5);
      if (!brand || !questions.length) return info('Could not infer a brand/category from this page');
      const answers = await Promise.all(questions.map((q) => askClaude(ctx.env, q, 700)));
      const ex = extractJson(await askClaude(ctx.env, `For each numbered answer, list the company/brand names it recommends or mentions. Return ONLY JSON: {"mentions":[["BrandA","BrandB"], ...]} in answer order (${answers.length} items).
${answers.map((a, i) => `ANSWER ${i + 1}:\n${a.slice(0, 1500)}`).join('\n\n')}`, 800));
      const lists: string[][] = ex.mentions ?? [];
      const b = brand.toLowerCase();
      const hits = answers.map((a, i) => a.toLowerCase().includes(b) || (lists[i] ?? []).some((n) => n.toLowerCase().includes(b)));
      const competitors = new Map<string, number>();
      lists.flat().filter((n) => !n.toLowerCase().includes(b)).forEach((n) => competitors.set(n, (competitors.get(n) ?? 0) + 1));
      const topComp = [...competitors.entries()].sort((a, c) => c[1] - a[1]).slice(0, 8);
      const n = hits.filter(Boolean).length;
      const ev = [
        { label: 'brand / category', value: `${brand} / ${plan.category}` },
        ...questions.map((q, i) => ({ label: `Q${i + 1} ${hits[i] ? '✓ mentioned' : '✗ not mentioned'}`, value: q })),
        ...topComp.map(([c, k]) => ({ label: 'competitor mentioned', value: `${c} (${k}/5)` })),
        { label: 'caveat', value: `Single-model estimate (Claude, no web search): indicative only, not a measurement of ChatGPT/Perplexity/Google AI.` },
      ];
      const s = `${brand} mentioned in ${n}/5 buyer questions${topComp.length ? `; competitors: ${topComp.slice(0, 3).map((c) => c[0]).join(', ')}` : ''}`;
      if (n >= 3) return ok(s, ev);
      return warn(s, ev, 'Build entity signals (schema, sameAs, third-party mentions, comparison/FAQ content) so models associate your brand with these questions.', 50);
    } catch (e) {
      return info(`AI visibility probe failed: ${(e as Error).message.slice(0, 120)}`);
    }
  },
};
