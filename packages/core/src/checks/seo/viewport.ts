import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'viewport', group: 'seo', title: 'Mobile viewport',
  async run({ $ }) {
    const v = $('meta[name="viewport" i]').attr('content');
    if (!v) return fail('No viewport meta tag — page is not mobile-friendly', [], 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.', 10);
    const ev = [{ label: 'viewport', value: v }];
    if (!/width\s*=\s*device-width/i.test(v)) return warn('Viewport does not use width=device-width', ev, 'Use width=device-width, initial-scale=1.', 50);
    if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(v)) return warn('Viewport blocks zooming (accessibility issue)', ev, 'Remove user-scalable=no / maximum-scale=1.', 70);
    return ok('Responsive viewport set', ev);
  },
};
