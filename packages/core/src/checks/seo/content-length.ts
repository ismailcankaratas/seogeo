import type { Check } from '../../types.js';
import { mainText, wordCount } from '../../util/text.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'content-length', group: 'seo', title: 'Main content length', weight: 1.5,
  async run({ html }) {
    const n = wordCount(mainText(html));
    const ev = [{ label: 'words in main content', value: String(n) }];
    if (n < 100) return fail(`Thin content: only ${n} words`, ev, 'Pages with very little text rarely rank or get cited. Add genuinely useful, specific content.', 15);
    if (n < 300) return warn(`Light content: ${n} words`, ev, 'Aim for 300+ words of substantive content for informational pages.', 60);
    return ok(`${n} words of main content`, ev);
  },
};
