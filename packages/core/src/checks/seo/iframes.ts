import type { Check } from '../../types.js';
import { info, warn } from '../helpers.js';

export const check: Check = {
  id: 'iframes', group: 'seo', title: 'Iframes', weight: 0.3,
  async run({ $, url }) {
    const frames = $('iframe').toArray();
    if (!frames.length) return info('No iframes');
    const ev = frames.map((f) => ({ label: new URL($(f).attr('src') ?? '/', url.toString()).toString(), value: $(f).attr('title') ? `title="${$(f).attr('title')}"` : 'no title attribute' }));
    const untitled = frames.filter((f) => !$(f).attr('title')).length;
    return untitled ? warn(`${frames.length} iframe(s), ${untitled} without a title`, ev, 'Add a title attribute to each iframe (accessibility). Content inside iframes is usually not credited to your page.', 80) : info(`${frames.length} iframe(s)`, ev);
  },
};
