import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'https-ssl', group: 'tech', title: 'HTTPS / SSL certificate', weight: 2,
  async run({ url, tls }) {
    if (url.protocol !== 'https:') return fail('Site is served over plain HTTP', [{ label: 'final URL', value: url.toString() }], 'Install a TLS certificate (free via Let\'s Encrypt) and redirect to HTTPS.', 0);
    if (!tls) return warn('Could not read the TLS certificate', [], 'Check that port 443 is reachable.', 50);
    const ev = [
      { label: 'issuer', value: tls.issuer ?? '?' }, { label: 'subject', value: tls.subject ?? '?' },
      { label: 'valid until', value: `${tls.validTo} (${tls.daysLeft} days left)` }, { label: 'protocol', value: tls.protocol ?? '?' },
      { label: 'host match', value: tls.hostMatches ? 'yes' : 'NO' }, { label: 'SANs', value: tls.altNames.slice(0, 6).join(', ') },
    ];
    if (!tls.authorized) return fail(`Certificate is not trusted: ${tls.authError}`, ev, 'Fix the certificate chain / reissue the certificate.', 5);
    if (!tls.hostMatches) return fail('Certificate does not match the hostname', ev, 'Reissue a certificate that covers this hostname.', 10);
    if ((tls.daysLeft ?? 99) < 7) return fail(`Certificate expires in ${tls.daysLeft} days`, ev, 'Renew now and automate renewal.', 25);
    if ((tls.daysLeft ?? 99) < 30) return warn(`Certificate expires in ${tls.daysLeft} days`, ev, 'Renew soon and automate renewal.', 75);
    return ok(`Valid certificate, ${tls.daysLeft} days left (${tls.protocol})`, ev);
  },
};
