import type { Check } from '../../types.js';
import { ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'favicon', group: 'tech', title: 'Favicon & app icons', weight: 0.5,
  async run(ctx) {
    const { $, url } = ctx;
    const abs = (h: string) => new URL(h, url).toString();
    const icons = $('link[rel~="icon" i], link[rel="shortcut icon" i]').map((_, e) => abs($(e).attr('href') ?? '')).get();
    const apple = $('link[rel^="apple-touch-icon" i]').map((_, e) => abs($(e).attr('href') ?? '')).get();
    const manifest = $('link[rel="manifest" i]').attr('href');
    const ico = await ctx.get(`${url.origin}/favicon.ico`, { method: 'HEAD', timeoutMs: 8000 });
    const icoOk = ico.status === 200;
    const ev = [
      ...icons.map((i) => ({ label: 'icon link', value: i })), { label: '/favicon.ico', value: icoOk ? 'reachable' : `HTTP ${ico.status || 'error'}` },
      ...apple.map((i) => ({ label: 'apple-touch-icon', value: i })), { label: 'manifest', value: manifest ? abs(manifest) : 'none' },
    ];
    if (!icons.length && !icoOk) return warn('No favicon found', ev, 'Add <link rel="icon"> (and /favicon.ico) — Google shows it in mobile results.', 30);
    if (!apple.length) return warn('Favicon present, but no apple-touch-icon', ev, 'Add a 180×180 apple-touch-icon.', 80);
    return ok('Favicon, apple-touch-icon present', ev);
  },
};
