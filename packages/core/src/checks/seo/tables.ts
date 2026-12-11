import type { Check } from '../../types.js';
import { info } from '../helpers.js';

export const check: Check = {
  id: 'tables', group: 'seo', title: 'Tables', weight: 0.3,
  async run({ $ }) {
    const t = $('table').toArray();
    if (!t.length) return info('No tables');
    return info(`${t.length} table(s) — good for AI extraction when they have headers`, t.map((e, i) => ({
      label: `table ${i + 1}`, value: `${$(e).find('tr').length} rows, ${$(e).find('th').length ? 'has <th>' : 'no <th>'}${$(e).find('caption').length ? ', has caption' : ''}`,
    })));
  },
};
