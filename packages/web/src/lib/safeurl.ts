import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { BOT_UA, blockedHostnameReason, httpGet, isOptedOut, isBlockedError, nonPublicIpReason, normalizeUrl, validateUrl, type NetworkPolicy } from '@seogeo/core';

/** Network policy for web audits. The real SSRF enforcement happens inside core (safe dispatcher + guarded Playwright). */
export function webNetworkPolicy(): NetworkPolicy {
  return { blockPrivate: process.env.SEOGEO_ALLOW_PRIVATE !== '1' };
}

/**
 * Fast, user-facing pre-check (gives a clear error before queueing). Not the security boundary:
 * redirects, DNS rebinding and subrequests are enforced by core when blockPrivate is on.
 */
export async function checkTarget(input: string): Promise<{ url: string } | { error: 'invalid' | 'private' }> {
  let u: URL;
  try { u = new URL(normalizeUrl(input)); } catch { return { error: 'invalid' }; }
  if (!/^https?:$/.test(u.protocol)) return { error: 'invalid' };
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const policy = webNetworkPolicy();
  if (!policy.blockPrivate) return { url: u.toString() };
  try { validateUrl(u, policy); } catch (e) {
    if (!isBlockedError(e)) return { error: 'invalid' };
    // Single-label names ("foo") are typos more often than probes.
    return blockedHostnameReason(host) === 'single-label hostname' ? { error: 'invalid' } : { error: 'private' };
  }
  if (net.isIP(host)) return { url: u.toString() };
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length) return { error: 'invalid' };
    if (addrs.some((a) => nonPublicIpReason(a.address))) return { error: 'private' };
  } catch { return { error: 'invalid' }; }
  return { url: u.toString() };
}

/** Fetches the target's robots.txt and reports whether it opts out of seogeo for this URL. Fails open. */
export async function checkOptOut(url: string, robotsPath: string): Promise<boolean> {
  try {
    const res = await httpGet(`${new URL(url).origin}/robots.txt`, { ua: BOT_UA, timeoutMs: 8000, maxBytes: 500_000, network: webNetworkPolicy() });
    if (res.status !== 200 || /<html/i.test(res.text.slice(0, 500))) return false;
    return isOptedOut(res.text, robotsPath).optedOut;
  } catch { return false; }
}
