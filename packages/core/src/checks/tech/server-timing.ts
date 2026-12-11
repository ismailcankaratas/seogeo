import type { Check } from '../../types.js';
import { ok, warn, fail } from '../helpers.js';

const ms = (n: number | null) => (n === null ? 'n/a' : `${Math.round(n)} ms`);

export const check: Check = {
  id: 'server-timing', group: 'tech', title: 'Server response time', weight: 1.5,
  async run({ timings: t, headers }) {
    const ev = [
      { label: 'DNS lookup', value: ms(t.dnsMs) }, { label: 'TLS connect', value: ms(t.connectMs) },
      { label: 'TTFB', value: ms(t.ttfbMs) }, { label: 'total download', value: ms(t.totalMs) },
      ...(headers['server'] ? [{ label: 'Server', value: headers['server'] }] : []),
      ...(headers['x-powered-by'] ? [{ label: 'X-Powered-By', value: headers['x-powered-by'] }] : []),
    ];
    if (t.ttfbMs > 1800) return fail(`Slow server: TTFB ${ms(t.ttfbMs)}`, ev, 'Add caching/CDN or optimise backend work; target TTFB under 800 ms.', 20);
    if (t.ttfbMs > 800) return warn(`TTFB ${ms(t.ttfbMs)} is above the 800 ms target`, ev, 'Use full-page caching or a CDN.', 65);
    return ok(`TTFB ${ms(t.ttfbMs)}`, ev);
  },
};
