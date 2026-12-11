/** Pure URL helpers shared by the cache, the per-host limiter and the opt-out check. */

const TRACKING = /^(utm_[a-z0-9_]*|gclid|fbclid|msclkid|mc_eid|igshid)$/i;

/** Limiter key for a target: lowercase hostname without a leading `www.` and without a trailing dot. */
export function hostKey(input: string): string {
  try { return new URL(input).hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, ''); } catch { return input.toLowerCase().replace(/^www\./, ''); }
}

/** Canonical form of a URL for caching: no hash, no tracking params, sorted query, no trailing slash, lowercase host. */
export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = '';
    u.hostname = u.hostname.toLowerCase();
    const keep = [...u.searchParams.entries()].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    u.search = '';
    for (const [k, v] of keep) u.searchParams.append(k, v);
    if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    return u.toString();
  } catch { return url; }
}

/** Path + query the robots.txt rules are evaluated against. */
export const robotsPathOf = (url: string): string => { try { const u = new URL(url); return `${u.pathname}${u.search}`; } catch { return '/'; } };
