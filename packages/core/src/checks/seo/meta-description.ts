import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'meta-description', group: 'seo', title: 'Meta description',
  async run({ $ }) {
    const d = $('meta[name="description" i]').first().attr('content')?.trim();
    if (!d) return fail('No meta description', [], 'Add a meta description of 70-160 characters that sells the click.', 10);
    const len = [...d].length;
    const ev = [{ label: 'description', value: d }, { label: 'length', value: `${len} characters` }];
    if (len < 70) return warn(`Description is short (${len} chars)`, ev, 'Expand to 70-160 characters.', 65);
    if (len > 160) return warn(`Description is long (${len} chars) and will be truncated`, ev, 'Shorten to ≤160 characters.', 75);
    return ok(`Description length is good (${len} chars)`, ev);
  },
};
