import type { Check } from '../../types.js';
import { ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'lang', group: 'seo', title: 'Language attribute', weight: 0.5,
  async run({ $ }) {
    const lang = $('html').attr('lang')?.trim();
    if (!lang) return warn('<html> has no lang attribute', [], 'Add lang="en" (or "tr", …) to <html> — it helps search engines, screen readers and AI parsers.', 50);
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang)) return warn(`lang="${lang}" does not look like a valid BCP-47 tag`, [{ label: 'lang', value: lang }], 'Use a valid code such as en, en-US or tr.', 60);
    return ok(`lang="${lang}"`, [{ label: 'lang', value: lang }]);
  },
};
