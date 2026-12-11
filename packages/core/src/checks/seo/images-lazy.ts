import type { Check } from '../../types.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'images-lazy', group: 'seo', title: 'Images: lazy loading', weight: 0.5,
  async run({ $ }) {
    const imgs = $('img').toArray();
    if (imgs.length < 4) return info(`Only ${imgs.length} image(s); lazy loading not relevant`);
    const lazy = imgs.filter((e) => $(e).attr('loading') === 'lazy').length;
    const ev = [{ label: 'total images', value: String(imgs.length) }, { label: 'loading="lazy"', value: String(lazy) }];
    const firstLazy = $(imgs[0]).attr('loading') === 'lazy';
    if (lazy === 0) return warn('No images use native lazy loading', ev, 'Add loading="lazy" to below-the-fold images.', 60);
    if (firstLazy) return warn('The first image is lazy-loaded (can hurt LCP)', ev, 'Do not lazy-load the hero/LCP image; consider fetchpriority="high".', 70);
    return ok(`${lazy} of ${imgs.length} images are lazy-loaded`, ev);
  },
};
