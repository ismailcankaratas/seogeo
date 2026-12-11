import type { Check } from '../../types.js';
import { cap, fail, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'images-alt', group: 'seo', title: 'Images: ALT text', weight: 1.5,
  async run({ $, url }) {
    const imgs = $('img').toArray();
    if (!imgs.length) return info('No <img> elements');
    const missing = imgs.filter((e) => $(e).attr('alt') === undefined).map((e) => new URL($(e).attr('src') ?? $(e).attr('data-src') ?? '(no src)', url.toString()).toString().replace(/^data:.{0,30}.*/, 'data:… (inline)'));
    if (!missing.length) return ok(`All ${imgs.length} images have an alt attribute`);
    const pct = missing.length / imgs.length;
    const ev = cap(missing.map((m) => ({ label: m, value: 'missing alt' })), 40);
    const s = `${missing.length} of ${imgs.length} images have no alt attribute`;
    const fix = 'Describe each meaningful image in alt; use alt="" for purely decorative ones.';
    return pct > 0.3 ? fail(s, ev, fix, Math.round(100 - pct * 100)) : warn(s, ev, fix, Math.round(100 - pct * 100));
  },
};
