import type { Check } from '../../types.js';
import { keywordStats } from '../../parsers/keywords.js';
import { mainText } from '../../util/text.js';
import { info, warn } from '../helpers.js';

export const check: Check = {
  id: 'keywords', group: 'seo', title: 'Keyword frequency', weight: 0.5,
  async run({ html }) {
    const k = keywordStats(mainText(html), 10);
    if (k.totalWords < 30) return info('Not enough text to analyse keywords');
    const ev = [
      ...k.terms.map((t) => ({ label: t.term, value: `${t.count}× (${t.density}%)` })),
      ...k.bigrams.map((b) => ({ label: `“${b.term}”`, value: `${b.count}×` })),
    ];
    const stuffed = k.terms.filter((t) => t.density > 5);
    if (stuffed.length) return warn(`Possible keyword stuffing: ${stuffed.map((s) => s.term).join(', ')}`, ev, 'Keep any single term under ~3-4% of the text; write naturally.', 60);
    return info(`Top terms: ${k.terms.slice(0, 5).map((t) => t.term).join(', ')}`, ev);
  },
};
