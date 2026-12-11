import type { Check } from '../../types.js';
import { analyzeCitability, citabilityScore } from '../../parsers/citability.js';
import { parseJsonLd } from '../../parsers/jsonld.js';
import { fail, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'citability', group: 'geo', title: 'Citability (answer-ready content)', weight: 4,
  async run({ html, $, url }) {
    const s = analyzeCitability(html, url.hostname);
    const faq = parseJsonLd($).types.includes('FAQPage');
    if (s.contentWords < 60) return info(`Too little content (${s.contentWords} words) to judge citability`, [{ label: 'main content words', value: String(s.contentWords) }]);
    const score = citabilityScore(s, faq);
    const p = s.paragraphs;
    const ev = [
      { label: 'question-style headings', value: s.questionHeadings.length ? s.questionHeadings.slice(0, 6).join(' | ') : 'none' },
      { label: 'answer-first paragraphs', value: `${s.answerFirst.good}/${s.answerFirst.checked} headings are followed by a short declarative first sentence` },
      ...s.answerFirst.good_examples.map((e) => ({ label: '  ✓ answer-first', value: `${e.heading} → ${e.sentence}` })),
      ...s.answerFirst.bad_examples.map((e) => ({ label: '  ✗ not answer-first', value: `${e.heading} → ${e.sentence.slice(0, 140)}` })),
      { label: 'lists / tables', value: `${s.lists} / ${s.tables}` },
      { label: 'statistics & numbers', value: s.stats.length ? `${s.stats.length}, e.g. "${s.stats[0]}"` : 'none' },
      { label: 'outbound citations', value: s.citations.length ? `${s.citations.length}: ${s.citations.slice(0, 3).join(', ')}` : 'none' },
      { label: 'FAQPage schema', value: faq ? 'yes' : 'no' },
      { label: 'paragraphs', value: `${p.count} (avg ${p.avgWords} words; ${p.short} short, ${p.medium} medium, ${p.long} long >120w)` },
    ];
    const gaps: string[] = [];
    if (!s.questionHeadings.length) gaps.push('turn some headings into the questions people ask');
    if (s.answerFirst.checked && s.answerFirst.good / s.answerFirst.checked < 0.5) gaps.push('lead each section with a one-sentence direct answer');
    if (!s.lists && !s.tables) gaps.push('add lists or tables');
    if (!s.stats.length) gaps.push('back claims with concrete numbers');
    if (!s.citations.length) gaps.push('cite and link your sources');
    if (!faq) gaps.push('add FAQPage schema where you answer questions');
    const fix = gaps.length ? `To be quoted by AI answers: ${gaps.join('; ')}.` : undefined;
    const summary = `Citability ${score}/100 — ${s.questionHeadings.length} question headings, ${s.answerFirst.good}/${s.answerFirst.checked} answer-first, ${s.stats.length} stats, ${s.citations.length} citations`;
    if (score >= 70) return ok(summary, ev, { data: s });
    return (score >= 40 ? warn : fail)(summary, ev, fix!, score, { data: s });
  },
};
