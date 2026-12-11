import * as cheerio from 'cheerio';
import type { Check, Context } from '../../types.js';
import { snippet, words } from '../../util/text.js';
import { fail, ok, warn } from '../helpers.js';

export interface AiViewData {
  method: 'playwright' | 'heuristic';
  visiblePct: number;
  rawWords: number;
  renderedWords: number | null;
  rawSnippet: string;
  renderedSnippet: string | null;
  note?: string;
}

/** Share of the rendered words that already exist in the raw (non-JS) text. */
export function visibilityPct(raw: string, rendered: string): number {
  const bag = new Map<string, number>();
  for (const w of words(raw)) bag.set(w, (bag.get(w) ?? 0) + 1);
  const rw = words(rendered);
  if (!rw.length) return 100;
  let hit = 0;
  for (const w of rw) { const c = bag.get(w) ?? 0; if (c > 0) { hit++; bag.set(w, c - 1); } }
  return Math.round((hit / rw.length) * 100);
}

/** Heuristic used when Playwright is not installed. */
export function heuristicPct(html: string, rawWordCount: number): { pct: number; note: string } {
  const $ = cheerio.load(html);
  const scripts = $('script[src]').length + $('script:not([src]):not([type="application/ld+json"])').length;
  const mount = $('#root, #app, #__next, #__nuxt, [data-reactroot], app-root, #svelte').first();
  const mountWords = mount.length ? words(mount.text()).length : null;
  const noscript = /enable javascript|requires javascript|javascript is required|javascript gerekli/i.test($('noscript').text());
  if (!scripts) return { pct: 100, note: 'no scripts on the page, so everything is static HTML' };
  if (mount.length && (mountWords ?? 0) < 20) return { pct: Math.min(15, rawWordCount), note: 'client-side app shell detected (empty mount point)' };
  if (noscript && rawWordCount < 80) return { pct: 10, note: '"enable JavaScript" notice and very little server-rendered text' };
  if (rawWordCount < 50 && scripts > 5) return { pct: 25, note: 'very little text but many scripts — likely rendered client-side' };
  if (rawWordCount >= 300) return { pct: 90, note: 'substantial server-rendered text' };
  return { pct: 75, note: 'some server-rendered text; some content may still load via JS' };
}

export async function computeAiView(ctx: Context): Promise<AiViewData> {
  const rawWords = words(ctx.rawText).length;
  const r = await ctx.rendered();
  if (r.ok) {
    const pct = visibilityPct(ctx.rawText, r.text);
    return { method: 'playwright', visiblePct: pct, rawWords, renderedWords: words(r.text).length, rawSnippet: snippet(ctx.rawText), renderedSnippet: snippet(r.text) };
  }
  const h = heuristicPct(ctx.html, rawWords);
  return { method: 'heuristic', visiblePct: h.pct, rawWords, renderedWords: null, rawSnippet: snippet(ctx.rawText), renderedSnippet: null, note: `${h.note}. ${r.reason}; install Playwright (pnpm add playwright && npx playwright install chromium) for an exact comparison.` };
}

export const check: Check = {
  id: 'ai-eye-view', group: 'geo', title: "AI's-eye view: visible without JavaScript", weight: 4,
  async run(ctx) {
    const d = await computeAiView(ctx);
    const ev = [
      { label: 'method', value: d.method === 'playwright' ? 'raw HTML vs Playwright-rendered DOM' : 'heuristic (Playwright not available)' },
      { label: 'visible without JS', value: `${d.visiblePct}%` },
      { label: 'words in raw HTML', value: String(d.rawWords) },
      ...(d.renderedWords !== null ? [{ label: 'words after rendering', value: String(d.renderedWords) }] : []),
      { label: 'RAW HTML TEXT (what most AI crawlers see)', value: d.rawSnippet || '(empty)' },
      ...(d.renderedSnippet !== null ? [{ label: 'RENDERED TEXT (what a browser user sees)', value: d.renderedSnippet || '(empty)' }] : []),
      ...(d.note ? [{ label: 'note', value: d.note }] : []),
    ];
    const tag = d.method === 'heuristic' ? ' (estimate)' : '';
    const data = d;
    if (d.visiblePct < 50) return fail(`Only ${d.visiblePct}% of your content is visible without JavaScript${tag}. GPTBot, ClaudeBot and most AI crawlers do not run JS — they see an empty shell.`, ev,
      'Server-side render (SSR/SSG) or pre-render the main content so it is present in the initial HTML.', Math.max(5, d.visiblePct), { headline: `${d.visiblePct}% visible without JS`, data });
    if (d.visiblePct < 85) return warn(`${d.visiblePct}% of content visible without JavaScript${tag}`, ev, 'Move key content (headings, answers, product info) into server-rendered HTML.', d.visiblePct, { headline: `${d.visiblePct}% visible without JS`, data });
    return ok(`${d.visiblePct}% of content is visible without JavaScript${tag}`, ev, { data });
  },
};
