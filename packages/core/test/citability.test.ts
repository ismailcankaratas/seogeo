import { describe, expect, it } from 'vitest';
import { analyzeCitability, citabilityScore, isAnswerFirst, isQuestion } from '../src/parsers/citability.js';

describe('question detection', () => {
  it('detects English and Turkish question headings', () => {
    for (const q of ['What is GEO?', 'How does it work', 'SEO nedir?', 'Nasıl çalışır', 'Fiyatı yüksek mi', 'Why now']) expect(isQuestion(q), q).toBe(true);
    for (const n of ['Pricing', 'Our team', 'Kurulum adımları']) expect(isQuestion(n), n).toBe(false);
  });
  it('answer-first means a short declarative first sentence', () => {
    expect(isAnswerFirst('GEO is the practice of optimising content for AI answer engines.')).toBe(true);
    expect(isAnswerFirst('What do you think about this?')).toBe(false);
    expect(isAnswerFirst('Well.')).toBe(false);
    expect(isAnswerFirst('word '.repeat(50) + '.')).toBe(false);
  });
});

const good = `<html><body><nav><a href="https://nav.com">nav</a></nav><main>
<h1>Guide</h1>
<h2>What is GEO?</h2><p>GEO is the practice of optimising content for AI answer engines. It matters because 40% of searches now end in an AI answer.</p>
<ul><li>one</li><li>two</li></ul>
<h2>Why does it matter?</h2><p>Citations drive brand discovery in assistants today. According to <a href="https://source.org/study">a study</a>, traffic grew 3x.</p>
<table><tr><th>a</th></tr></table>
</main></body></html>`;

describe('analyzeCitability', () => {
  const s = analyzeCitability(good, 'site.com');
  it('finds question headings, answer-first paragraphs, lists, tables', () => {
    expect(s.questionHeadings).toEqual(['What is GEO?', 'Why does it matter?']);
    expect(s.answerFirst).toMatchObject({ checked: 2, good: 2 });
    expect(s.lists).toBe(1);
    expect(s.tables).toBe(1);
  });
  it('finds statistics and outbound citations (ignoring nav chrome)', () => {
    expect(s.stats.some((x) => x.includes('40%'))).toBe(true);
    expect(s.citations).toEqual(['https://source.org/study']);
  });
  it('scores rich content higher than a wall of text', () => {
    const wall = analyzeCitability(`<main><h2>Intro</h2><p>${'lorem ipsum dolor sit amet '.repeat(60)}</p></main>`, 'site.com');
    expect(citabilityScore(s, true)).toBeGreaterThan(citabilityScore(wall, false) + 40);
  });
});
