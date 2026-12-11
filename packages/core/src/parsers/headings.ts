import type { CheerioAPI } from 'cheerio';
import { normalize } from '../util/text.js';

export interface Heading { level: number; text: string }
export interface HeadingsAnalysis {
  list: Heading[];
  h1Count: number;
  empty: Heading[];
  tooLong: Heading[];
  skipped: { from: number; to: number; text: string }[];
}

export const HEADING_MAX = 70;

export function parseHeadings($: CheerioAPI): HeadingsAnalysis {
  const list: Heading[] = $('h1,h2,h3,h4,h5,h6')
    .map((_, e) => ({ level: Number(e.tagName.slice(1)), text: normalize($(e).text()) }))
    .get();
  const skipped: HeadingsAnalysis['skipped'] = [];
  let prev = 0;
  for (const h of list) {
    if (prev && h.level > prev + 1) skipped.push({ from: prev, to: h.level, text: h.text });
    prev = h.level;
  }
  return {
    list,
    h1Count: list.filter((h) => h.level === 1).length,
    empty: list.filter((h) => !h.text),
    tooLong: list.filter((h) => h.text.length > HEADING_MAX),
    skipped,
  };
}
