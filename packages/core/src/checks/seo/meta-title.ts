import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'meta-title', group: 'seo', title: 'Meta title', weight: 2,
  async run({ $ }) {
    const titles = $('head title').map((_, e) => $(e).text().trim()).get();
    if (!titles.length || !titles[0]) return fail('No <title> tag', [], 'Add a unique, descriptive <title> of 30-60 characters.', 0);
    const t = titles[0], len = [...t].length;
    const ev = [{ label: 'title', value: t }, { label: 'length', value: `${len} characters` }];
    if (titles.length > 1) return warn(`${titles.length} <title> tags found`, [...ev, ...titles.slice(1).map((x) => ({ label: 'extra title', value: x }))], 'Keep exactly one <title>.', 50);
    if (len < 30) return warn(`Title is short (${len} chars)`, ev, 'Aim for 30-60 characters and put the main topic first.', 65);
    if (len > 60) return warn(`Title is long (${len} chars) and may be truncated in results`, ev, 'Shorten to ~60 characters.', 75);
    return ok(`Title length is good (${len} chars)`, ev);
  },
};
