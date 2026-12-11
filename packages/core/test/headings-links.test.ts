import * as cheerio from 'cheerio';
import { describe, expect, it } from 'vitest';
import { parseHeadings } from '../src/parsers/headings.js';
import { parseLinks } from '../src/parsers/links.js';
import { keywordStats } from '../src/parsers/keywords.js';
import { heuristicPct, visibilityPct } from '../src/checks/geo/ai-eye-view.js';

describe('headings', () => {
  it('lists order, counts H1s, flags skipped levels, empties and long headings', () => {
    const $ = cheerio.load(`<h1>A</h1><h1>B</h1><h3>Skipped</h3><h2></h2><h2>${'x'.repeat(80)}</h2>`);
    const h = parseHeadings($);
    expect(h.list.map((x) => x.level)).toEqual([1, 1, 3, 2, 2]);
    expect(h.h1Count).toBe(2);
    expect(h.skipped).toEqual([{ from: 1, to: 3, text: 'Skipped' }]);
    expect(h.empty).toHaveLength(1);
    expect(h.tooLong).toHaveLength(1);
  });
});

describe('links', () => {
  const html = `
    <a href="/about">About</a><a href="https://www.site.com/x">www internal</a>
    <a href="https://other.com/a" target="_blank">Other</a>
    <a href="https://safe.com" target="_blank" rel="noopener nofollow">Safe</a>
    <a href="#">Empty</a><a href="javascript:void(0)">JS</a><a href="mailto:a@b.c">mail</a>
    <a href="/icon"><img src="i.png"></a><a href="/ok" aria-label="Label"></a>`;
  const l = parseLinks(cheerio.load(html), 'https://site.com/page');
  it('splits internal / external / other', () => {
    expect(l.internal.map((x) => x.href)).toContain('https://site.com/about');
    expect(l.internal).toHaveLength(4);
    expect(l.external).toHaveLength(2);
    expect(l.other).toHaveLength(1);
  });
  it('finds empty hrefs and anchors without text', () => {
    expect(l.emptyHref).toHaveLength(2);
    expect(l.emptyAnchor.map((x) => x.href)).toEqual(['https://site.com/icon']);
  });
  it('lists dofollow externals and unsafe _blank', () => {
    expect(l.externalDofollow.map((x) => x.href)).toEqual(['https://other.com/a']);
    expect(l.blankNoNoopener.map((x) => x.href)).toEqual(['https://other.com/a']);
  });
});

describe('keywords (TR + EN stopwords)', () => {
  it('ignores stopwords in both languages', () => {
    const k = keywordStats('Seo araçları ve seo analizi için en iyi seo rehberi. The best seo guide and the tools for analysis. Araçları karşılaştır.', 3);
    expect(k.terms[0]!.term).toBe('seo');
    expect(k.terms.map((t) => t.term)).not.toContain('için');
    expect(k.terms.map((t) => t.term)).not.toContain('the');
  });
});

describe("AI's-eye view math", () => {
  it('computes % of rendered words present in raw text', () => {
    expect(visibilityPct('hello world', 'hello world')).toBe(100);
    expect(visibilityPct('loading', 'alpha beta gamma delta')).toBe(0);
    expect(visibilityPct('alpha beta', 'alpha beta gamma delta')).toBe(50);
  });
  it('heuristic detects empty SPA shells and static pages', () => {
    expect(heuristicPct('<body><div id="root"></div><script src="/app.js"></script></body>', 0).pct).toBeLessThan(20);
    expect(heuristicPct('<body><p>hi</p></body>', 1).pct).toBe(100);
  });
});
