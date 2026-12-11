import type { Check } from '../../types.js';
import { fail, info } from '../helpers.js';

export const check: Check = {
  id: 'dns-records', group: 'tech', title: 'DNS records', weight: 0.5,
  async run({ dns }) {
    const ev = (Object.entries(dns) as [string, string[]][]).filter(([, v]) => v.length).flatMap(([k, v]) => v.slice(0, 6).map((x) => ({ label: k, value: x })));
    if (!dns.A.length && !dns.AAAA.length && !dns.CNAME.length) return fail('No A/AAAA records resolved', ev, 'Check your DNS configuration.', 20);
    const notes = [dns.AAAA.length ? 'IPv6 ✓' : 'no IPv6', dns.MX.length ? 'MX ✓' : 'no MX', dns.CAA.length ? 'CAA ✓' : 'no CAA', dns.TXT.some((t) => /^v=spf1/.test(t)) ? 'SPF ✓' : 'no SPF'];
    return info(`${dns.A.length} A, ${dns.AAAA.length} AAAA, ${dns.NS.length} NS — ${notes.join(', ')}`, ev);
  },
};
