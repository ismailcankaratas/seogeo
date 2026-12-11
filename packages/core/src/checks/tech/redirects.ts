import type { Check } from '../../types.js';
import { fetchChain } from '../../util/http.js';
import { fail, ok, warn } from '../helpers.js';

const fmt = (hops: { url: string; status: number }[]) => hops.map((h) => `${h.status} ${h.url}`).join('  →  ');

export const check: Check = {
  id: 'redirects', group: 'tech', title: 'Redirects (http→https, www, chain)', weight: 1.5,
  async run(ctx) {
    const host = ctx.url.hostname;
    const ev: { label: string; value: string }[] = [{ label: 'requested → final', value: fmt(ctx.redirectChain) }];
    const issues: string[] = [];
    let severe = false;

    const httpProbe = await fetchChain(`http://${host}/`, { ua: ctx.userAgent, readBody: false, timeoutMs: 10_000, network: ctx.network }).catch(() => null);
    if (httpProbe) {
      ev.push({ label: 'http:// probe', value: fmt(httpProbe.hops) });
      if (!httpProbe.finalUrl.startsWith('https://')) { issues.push('http:// does not redirect to https://'); severe = true; }
      else if (httpProbe.hops[0] && httpProbe.hops[0].status !== 301 && httpProbe.hops[0].status !== 308) issues.push(`http→https uses ${httpProbe.hops[0].status} (use 301/308)`);
    } else ev.push({ label: 'http:// probe', value: 'port 80 not reachable' });

    const alt = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
    const altProbe = await fetchChain(`https://${alt}/`, { ua: ctx.userAgent, readBody: false, timeoutMs: 10_000, network: ctx.network }).catch(() => null);
    if (altProbe) {
      ev.push({ label: `${alt} probe`, value: fmt(altProbe.hops) });
      if (new URL(altProbe.finalUrl).hostname !== host) { issues.push(`${alt} and ${host} both serve content (duplicate hosts)`); severe = true; }
    } else ev.push({ label: `${alt} probe`, value: 'does not resolve (ok, but visitors typing it get an error)' });

    const hops = ctx.redirectChain.length - 1;
    if (hops > 2) issues.push(`redirect chain has ${hops} hops`);
    if (!issues.length) return ok(hops ? `Clean redirects (${hops} hop${hops > 1 ? 's' : ''})` : 'No redirect needed; http→https and www are consistent', ev);
    return (severe ? fail : warn)(issues.join('; '), ev, 'Redirect http→https with a single 301, and pick one of www/non-www as canonical host.', severe ? 30 : 65);
  },
};
