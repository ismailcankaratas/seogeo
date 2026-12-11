import type { Check } from '../../types.js';
import { ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'social-tags', group: 'seo', title: 'Open Graph & Twitter Card',
  async run({ $ }) {
    const tags = $('meta[property^="og:" i], meta[name^="twitter:" i]').map((_, e) => ({ key: ($(e).attr('property') ?? $(e).attr('name'))!.toLowerCase(), value: $(e).attr('content') ?? '' })).get();
    const has = (k: string) => tags.some((t) => t.key === k && t.value);
    const required = ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card'];
    const missing = required.filter((k) => !has(k));
    const ev = [...tags.map((t) => ({ label: t.key, value: t.value })), ...missing.map((m) => ({ label: m, value: 'MISSING' }))];
    if (!tags.length) return warn('No Open Graph / Twitter Card tags — shared links will look bare', ev, 'Add og:title, og:description, og:image, og:url and twitter:card.', 30);
    if (missing.length) return warn(`Missing: ${missing.join(', ')}`, ev, `Add the missing tags: ${missing.join(', ')}.`, Math.round(100 - missing.length * 15));
    return ok(`All key social tags present (${tags.length} total)`, ev);
  },
};
