import type { Check } from '../../types.js';
import { cap, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'images-dimensions', group: 'seo', title: 'Images: width/height (layout shift)', weight: 0.5,
  async run({ $, url }) {
    const imgs = $('img').toArray();
    if (!imgs.length) return info('No <img> elements');
    const bad = imgs.filter((e) => !($(e).attr('width') && $(e).attr('height')) && !/aspect-ratio/.test($(e).attr('style') ?? ''));
    if (!bad.length) return ok(`All ${imgs.length} images declare width and height`);
    return warn(`${bad.length} of ${imgs.length} images lack width/height (causes layout shift)`,
      cap(bad.map((e) => ({ label: new URL($(e).attr('src') ?? '/', url.toString()).toString(), value: 'no width/height' })), 30),
      'Set width and height attributes (or CSS aspect-ratio) so the browser reserves space.', Math.round(100 - (bad.length / imgs.length) * 60));
  },
};
