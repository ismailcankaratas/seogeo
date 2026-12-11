import { mainRoot, normalize, sentences, wordCount } from '../util/text.js';

export interface CitabilityStats {
  headings: number;
  questionHeadings: string[];
  answerFirst: { checked: number; good: number; good_examples: { heading: string; sentence: string }[]; bad_examples: { heading: string; sentence: string }[] };
  lists: number;
  tables: number;
  stats: string[];
  citations: string[];
  paragraphs: { count: number; avgWords: number; medianWords: number; short: number; medium: number; long: number };
  contentWords: number;
}

const Q_START = /^(what|why|how|when|where|who|whom|which|can|could|does|do|did|is|are|was|were|should|will|would|ne|neden|nasıl|kaç|kaçtır|kim|kimler|hangi|nerede|nereden|ne zaman|niçin|niye)\b/i;
const Q_END_TR = /\b(mı|mi|mu|mü)\s*\??$/i;

export const isQuestion = (t: string) => /\?\s*$/.test(t) || Q_START.test(t) || Q_END_TR.test(t);

const STAT = /(?:[%％]\s?\d[\d.,]*|\d[\d.,]*\s?(?:%|percent|yüzde|x\b|×|million|billion|milyon|milyar|bin\b|k\b|₺|\$|€|TL\b|USD|EUR))/i;

/** A first sentence is "answer-first" if it is short, declarative and not itself a question. */
export function isAnswerFirst(sentence: string): boolean {
  const n = wordCount(sentence);
  return n >= 5 && n <= 30 && !/\?\s*$/.test(sentence) && !Q_START.test(sentence.trim());
}

export function analyzeCitability(html: string, host?: string): CitabilityStats {
  const { $, el } = mainRoot(html);
  const bare = (h: string) => h.replace(/^www\./, '').toLowerCase();

  const heads = el.find('h2,h3,h4').toArray();
  const questionHeadings: string[] = [];
  const good: { heading: string; sentence: string }[] = [];
  const bad: { heading: string; sentence: string }[] = [];
  let checked = 0;
  for (const h of heads) {
    const text = normalize($(h).text());
    if (!text) continue;
    if (isQuestion(text)) questionHeadings.push(text);
    const p = $(h).nextUntil('h1,h2,h3,h4,h5,h6', 'p').first();
    const ptxt = normalize(p.text());
    if (!ptxt) continue;
    checked++;
    const first = sentences(ptxt)[0] ?? ptxt;
    (isAnswerFirst(first) ? good : bad).push({ heading: text, sentence: first });
  }

  const lists = el.find('ul,ol').filter((_, l) => $(l).children('li').length >= 2).length;
  const tables = el.find('table').length;

  const statHits: string[] = [];
  for (const s of sentences(normalize(el.text()))) {
    if (STAT.test(s) && statHits.length < 12) statHits.push(s.length > 160 ? s.slice(0, 159) + '…' : s);
  }

  const citations = el.find('a[href^="http"]').toArray().map((a) => $(a).attr('href')!).filter((h) => {
    try { return !host || bare(new URL(h).hostname) !== bare(host); } catch { return false; }
  });

  const pw = el.find('p').toArray().map((p) => wordCount($(p).text())).filter((n) => n > 0).sort((a, b) => a - b);
  const sum = pw.reduce((a, b) => a + b, 0);
  return {
    headings: heads.length,
    questionHeadings,
    answerFirst: { checked, good: good.length, good_examples: good.slice(0, 3), bad_examples: bad.slice(0, 3) },
    lists, tables,
    stats: statHits,
    citations: [...new Set(citations)],
    paragraphs: {
      count: pw.length,
      avgWords: pw.length ? Math.round(sum / pw.length) : 0,
      medianWords: pw.length ? pw[Math.floor(pw.length / 2)]! : 0,
      short: pw.filter((n) => n < 20).length,
      medium: pw.filter((n) => n >= 20 && n <= 120).length,
      long: pw.filter((n) => n > 120).length,
    },
    contentWords: wordCount(el.text()),
  };
}

/** 0-100 citability score from the stats (pure, unit-testable). */
export function citabilityScore(s: CitabilityStats, hasFaqSchema: boolean): number {
  let pts = 0;
  pts += Math.min(15, s.questionHeadings.length * 5);
  pts += s.answerFirst.checked ? Math.round((s.answerFirst.good / s.answerFirst.checked) * 25) : 0;
  pts += Math.min(15, s.lists * 5 + s.tables * 5);
  pts += Math.min(15, s.stats.length * 3);
  pts += Math.min(15, s.citations.length * 5);
  pts += hasFaqSchema ? 10 : 0;
  const p = s.paragraphs;
  pts += p.count && p.long / p.count < 0.15 && p.medium > 0 ? 5 : 0;
  return Math.min(100, pts);
}
