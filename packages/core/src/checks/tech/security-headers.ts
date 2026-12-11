import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'security-headers', group: 'tech', title: 'Security headers',
  async run({ headers: h }) {
    const csp = h['content-security-policy'];
    const rows: [string, boolean, string, string][] = [
      ['Strict-Transport-Security', /max-age=\d{6,}/.test(h['strict-transport-security'] ?? ''), h['strict-transport-security'] ?? 'missing', 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains'],
      ['X-Frame-Options', !!h['x-frame-options'] || /frame-ancestors/.test(csp ?? ''), h['x-frame-options'] ?? (/frame-ancestors/.test(csp ?? '') ? 'via CSP frame-ancestors' : 'missing'), 'Add X-Frame-Options: SAMEORIGIN'],
      ['X-Content-Type-Options', /nosniff/i.test(h['x-content-type-options'] ?? ''), h['x-content-type-options'] ?? 'missing', 'Add X-Content-Type-Options: nosniff'],
      ['Referrer-Policy', !!h['referrer-policy'], h['referrer-policy'] ?? 'missing', 'Add Referrer-Policy: strict-origin-when-cross-origin'],
      ['Content-Security-Policy', !!csp, csp ? csp.slice(0, 100) + (csp.length > 100 ? '…' : '') : 'missing', 'Add a Content-Security-Policy (start with report-only)'],
    ];
    const present = rows.filter((r) => r[1]).length;
    const ev = rows.map((r) => ({ label: r[0], value: `${r[1] ? '✓' : '✗'} ${r[2]}` }));
    const missing = rows.filter((r) => !r[1]);
    const fix = missing.map((m) => m[3]).join('; ');
    const score = Math.round((present / rows.length) * 100);
    if (present >= 4) return present === 5 ? ok('All 5 security headers present', ev) : warn(`${present}/5 security headers (missing ${missing[0]![0]})`, ev, fix, score);
    return (present >= 2 ? warn : fail)(`${present}/5 security headers present`, ev, fix, score);
  },
};
