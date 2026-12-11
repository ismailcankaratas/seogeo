import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { normalizeUrl } from '@seogeo/core';

function isPrivateIp(ip: string): boolean {
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    if (l.startsWith('::ffff:')) return isPrivateIp(l.slice(7));
    return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80');
  }
  const [a, b] = ip.split('.').map(Number) as [number, number];
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** Rejects non-http(s) and private/loopback targets (basic SSRF guard). Returns a normalized URL or an error key. */
export async function checkTarget(input: string): Promise<{ url: string } | { error: 'invalid' | 'private' }> {
  let u: URL;
  try { u = new URL(normalizeUrl(input)); } catch { return { error: 'invalid' }; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.') && !net.isIP(u.hostname.replace(/^\[|\]$/g, ''))) return { error: 'invalid' };
  if (process.env.SEOGEO_ALLOW_PRIVATE === '1') return { url: u.toString() };
  try {
    const addrs = await lookup(u.hostname.replace(/^\[|\]$/g, ''), { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) return { error: 'private' };
  } catch { return { error: 'invalid' }; }
  return { url: u.toString() };
}
