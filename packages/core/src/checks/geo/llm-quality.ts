import type { Check } from '../../types.js';
import { askClaude, extractJson, hasLlm } from '../../llm.js';
import { mainText } from '../../util/text.js';
import { fail, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'llm-quality', group: 'geo', title: 'AI content review (E-E-A-T, intent, readability)', weight: 2,
  async run(ctx) {
    if (!hasLlm(ctx.env)) return info('Skipped — set ANTHROPIC_API_KEY to enable the LLM content review');
    const text = mainText(ctx.html).slice(0, 12_000);
    if (text.length < 200) return info('Skipped — not enough text to review');
    const lang = ctx.$('html').attr('lang') ?? 'the same language as the page';
    try {
      const raw = await askClaude(ctx.env, `You are a senior SEO/GEO content auditor. Review this web page content (URL: ${ctx.url}).
Write ALL text values in the page's own language (${lang}). Be specific and quote the page; no generic advice.
Return ONLY JSON: {"overall":0-100,"eeat":{"score":0-100,"notes":"..."},"intent":{"score":0-100,"notes":"search intent served + gaps"},"readability":{"score":0-100,"notes":"..."},"actions":[{"priority":1,"action":"..."}]} with 3-6 actions ordered by impact.
CONTENT:
${text}`, 1800);
      const j = extractJson(raw);
      const ev = [
        { label: 'E-E-A-T', value: `${j.eeat?.score}/100 — ${j.eeat?.notes}` }, { label: 'Search intent', value: `${j.intent?.score}/100 — ${j.intent?.notes}` },
        { label: 'Readability', value: `${j.readability?.score}/100 — ${j.readability?.notes}` },
        ...(j.actions ?? []).map((a: any) => ({ label: `Action #${a.priority}`, value: a.action })),
        { label: 'source', value: 'Single-model review (Claude); a judgment aid, not ground truth' },
      ];
      const score = Math.round(Number(j.overall) || 0);
      const fix = (j.actions ?? [])[0]?.action;
      const s = `AI review ${score}/100 (E-E-A-T ${j.eeat?.score}, intent ${j.intent?.score}, readability ${j.readability?.score})`;
      return score >= 75 ? ok(s, ev) : (score >= 50 ? warn : fail)(s, ev, fix ?? 'See the prioritised action plan.', score);
    } catch (e) {
      return info(`LLM review failed: ${(e as Error).message.slice(0, 120)}`);
    }
  },
};
