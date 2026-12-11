import type { Check } from '../../types.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'cache-headers', group: 'tech', title: 'Cache headers', weight: 0.5,
  async run({ headers: h }) {
    const keys = ['cache-control', 'etag', 'last-modified', 'expires', 'age', 'cf-cache-status', 'x-cache', 'vary'];
    const ev = keys.filter((k) => h[k]).map((k) => ({ label: k, value: h[k]! }));
    if (/no-store/.test(h['cache-control'] ?? '')) return info('Cache-Control: no-store (HTML is never cached)', ev);
    if (!h['cache-control'] && !h['etag'] && !h['last-modified'] && !h['expires']) return warn('No caching headers on the HTML', ev, 'Send Cache-Control and ETag/Last-Modified so repeat visits and crawlers can revalidate cheaply.', 55);
    return ok('Caching/validation headers present', ev);
  },
};
