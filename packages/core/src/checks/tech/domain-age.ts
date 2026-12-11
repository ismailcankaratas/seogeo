import type { Check } from '../../types.js';
import { registrableDomain } from '../../util/http.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'domain-age', group: 'tech', title: 'Domain age & expiry (RDAP)', weight: 0.5,
  async run(ctx) {
    const domain = registrableDomain(ctx.url.hostname);
    const res = await ctx.get(`https://rdap.org/domain/${domain}`, { timeoutMs: 12_000, headers: { accept: 'application/rdap+json' } });
    if (!res.ok) return info(`RDAP data not available for ${domain} (some registries, e.g. .tr, do not publish RDAP)`, [{ label: 'domain', value: domain }]);
    let data: any;
    try { data = JSON.parse(res.text); } catch { return info('RDAP returned unreadable data'); }
    const ev0 = (data.events ?? []) as { eventAction: string; eventDate: string }[];
    const at = (a: string) => ev0.find((e) => e.eventAction === a)?.eventDate;
    const reg = at('registration'), exp = at('expiration');
    const ageY = reg ? (Date.now() - new Date(reg).getTime()) / (365.25 * 86_400_000) : null;
    const left = exp ? Math.floor((new Date(exp).getTime() - Date.now()) / 86_400_000) : null;
    const ev = [
      { label: 'domain', value: domain }, { label: 'registered', value: reg ? `${reg.slice(0, 10)} (${ageY!.toFixed(1)} years)` : 'unknown' },
      { label: 'expires', value: exp ? `${exp.slice(0, 10)} (${left} days)` : 'unknown' },
      ...(data.status ? [{ label: 'status', value: [data.status].flat().join(', ') }] : []),
    ];
    if (left !== null && left < 30) return warn(`Domain expires in ${left} days`, ev, 'Renew the domain and enable auto-renew.', 40);
    return ok(`${ageY !== null ? ageY.toFixed(1) + ' years old' : 'age unknown'}${left !== null ? `, expires in ${left} days` : ''}`, ev);
  },
};
