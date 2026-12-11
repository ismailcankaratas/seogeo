/**
 * SSRF guard. When `blockPrivate` is on (public deployments), every outbound connection the engine makes
 * goes through `safeDispatcher()`: its DNS lookup rejects if ANY resolved address is non-public and the
 * socket then connects to exactly the address that was checked (no DNS-rebinding window).
 * URL-level checks (scheme, credentials, port, internal hostnames, literal IPs) run before every hop.
 */
import dns from 'node:dns';
import net from 'node:net';
import { Agent, buildConnector } from 'undici';

export interface NetworkPolicy {
  /** Refuse private/loopback/link-local/internal targets (and non-80/443 ports, credentials in URLs). */
  blockPrivate: boolean;
  /** Optional shared request budget: every fetchHop counts one request and fails once `max` is reached. */
  budget?: { used: number; max: number };
}

export const OPEN_NETWORK: NetworkPolicy = { blockPrivate: false };

export class BlockedTargetError extends Error {
  readonly code = 'BLOCKED_TARGET';
  constructor(readonly target: string, readonly reason: string) {
    super(`Blocked target ${target}: ${reason}`);
    this.name = 'BlockedTargetError';
  }
}

/** True if `e` (or anything in its `.cause` chain) is a BlockedTargetError. */
export function isBlockedError(e: unknown): e is Error {
  for (let x: any = e, i = 0; x && i < 8; x = x.cause, i++) if (x?.code === 'BLOCKED_TARGET' || x?.name === 'BlockedTargetError') return true;
  return false;
}

export function blockedErrorOf(e: unknown): BlockedTargetError | null {
  for (let x: any = e, i = 0; x && i < 8; x = x.cause, i++) if (x?.code === 'BLOCKED_TARGET') return x as BlockedTargetError;
  return null;
}

const v4 = new net.BlockList();
for (const [a, p] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) v4.addSubnet(a, p, 'ipv4');
v4.addAddress('255.255.255.255', 'ipv4');

const v6 = new net.BlockList();
for (const [a, p] of [
  ['::', 96], // ::, ::1 and deprecated IPv4-compatible ::a.b.c.d
  ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8], ['2001:db8::', 32],
  ['64:ff9b::', 96], ['64:ff9b:1::', 48], // NAT64
  ['2001::', 32], // Teredo
  ['100::', 64], // discard-only
] as const) v6.addSubnet(a, p, 'ipv6');

function expandV6(ip: string): number[] | null {
  let s = ip.toLowerCase().split('%')[0]!;
  const m = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (m) {
    const o = m[2]!.split('.').map(Number);
    s = `${m[1]}${((o[0]! << 8) | o[1]!).toString(16)}:${((o[2]! << 8) | o[3]!).toString(16)}`;
  }
  const [head, tail] = s.includes('::') ? s.split('::') as [string, string] : [s, null];
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const fill = tail === null ? 0 : 8 - h.length - t.length;
  if (fill < 0) return null;
  const parts = [...h, ...Array(fill).fill('0'), ...t].map((x) => parseInt(x, 16));
  return parts.length === 8 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? parts : null;
}

/** Returns a reason string if the IP literal is not a public unicast address, else null. */
export function nonPublicIpReason(ip: string): string | null {
  const addr = ip.replace(/^\[|\]$/g, '');
  const fam = net.isIP(addr);
  if (fam === 4) return v4.check(addr, 'ipv4') ? 'private/reserved IPv4 address' : null;
  if (fam === 6) {
    const p = expandV6(addr);
    if (!p) return 'unparseable IPv6 address';
    // IPv4-mapped ::ffff:a.b.c.d and 6to4 2002:AABB:CCDD:: embed an IPv4 address: judge that address.
    const embedded = p.slice(0, 5).every((x) => x === 0) && p[5] === 0xffff ? [p[6]!, p[7]!]
      : p[0] === 0x2002 ? [p[1]!, p[2]!] : null;
    if (embedded) {
      const v = `${embedded[0] >> 8}.${embedded[0] & 255}.${embedded[1] >> 8}.${embedded[1] & 255}`;
      if (v4.check(v, 'ipv4')) return `IPv6 address embeds private IPv4 ${v}`;
      if (p[5] === 0xffff) return null;
    }
    return v6.check(addr.split('%')[0]!, 'ipv6') ? 'private/reserved IPv6 address' : null;
  }
  return 'not an IP address';
}

/** Hostnames that must never be fetched (resolved addresses are checked separately). */
export function blockedHostnameReason(hostname: string): string | null {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!h) return 'empty host';
  if (net.isIP(h)) return nonPublicIpReason(h);
  if (h === 'localhost' || h.endsWith('.localhost')) return 'localhost';
  if (h.endsWith('.internal') || h === 'internal') return 'internal hostname';
  if (h.endsWith('.local') || h === 'local' || h.endsWith('.localdomain') || h.endsWith('.home.arpa') || h.endsWith('.arpa')) return 'local hostname';
  if (!h.includes('.')) return 'single-label hostname';
  return null;
}

/**
 * Validates one URL hop. Always: http(s) only. With blockPrivate: no credentials, port 80/443 only,
 * no internal hostnames or non-public literal IPs. (The WHATWG parser already canonicalizes
 * decimal/octal/hex IPv4 forms like 2130706433, 0x7f.1, 127.1 to dotted 127.0.0.1.)
 */
export function validateUrl(input: string | URL, policy: NetworkPolicy): URL {
  let u: URL;
  try { u = new URL(String(input)); } catch { throw new BlockedTargetError(String(input), 'invalid URL'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new BlockedTargetError(u.href, `unsupported scheme ${u.protocol}`);
  if (!policy.blockPrivate) return u;
  if (u.username || u.password) throw new BlockedTargetError(u.href, 'credentials in URL');
  if (u.port && u.port !== '80' && u.port !== '443') throw new BlockedTargetError(u.href, `port ${u.port} not allowed`);
  const why = blockedHostnameReason(u.hostname);
  if (why) throw new BlockedTargetError(u.href, why);
  return u;
}

type LookupCb = (err: NodeJS.ErrnoException | null, address?: string | dns.LookupAddress[], family?: number) => void;

/** net/tls-compatible `lookup`: resolves all addresses, rejects if any is non-public, returns only checked addresses. */
export function safeLookup(hostname: string, options: dns.LookupOptions | number | LookupCb, cb?: LookupCb): void {
  const callback = (typeof options === 'function' ? options : cb)!;
  const opts: dns.LookupOptions = typeof options === 'object' && options ? options : {};
  const hostWhy = blockedHostnameReason(hostname);
  if (hostWhy) { callback(new BlockedTargetError(hostname, hostWhy)); return; }
  dns.lookup(hostname, { all: true, family: opts.family ?? 0, hints: opts.hints }, (err, addrs) => {
    if (err) return callback(err);
    if (!addrs.length) return callback(Object.assign(new Error(`No addresses for ${hostname}`), { code: 'ENOTFOUND' }));
    for (const a of addrs) {
      const why = nonPublicIpReason(a.address);
      if (why) return callback(new BlockedTargetError(hostname, `resolves to ${a.address} (${why})`));
    }
    if (opts.all) callback(null, addrs);
    else callback(null, addrs[0]!.address, addrs[0]!.family);
  });
}

let agent: Agent | null = null;

/** Shared undici dispatcher that enforces the private-network block at connect time. */
export function safeDispatcher(): Agent {
  if (agent) return agent;
  const base = buildConnector({ lookup: safeLookup as any, timeout: 15_000 });
  agent = new Agent({
    connect(opts, cb) {
      // Literal IPs skip `lookup` inside net.connect, so check them here as well.
      const host = String(opts.hostname ?? '').replace(/^\[|\]$/g, '');
      if (net.isIP(host)) {
        const why = nonPublicIpReason(host);
        if (why) { cb(new BlockedTargetError(host, why), null); return; }
      }
      const port = String(opts.port || (opts.protocol === 'https:' ? 443 : 80));
      if (port !== '80' && port !== '443') { cb(new BlockedTargetError(host, `port ${port} not allowed`), null); return; }
      base(opts, cb);
    },
  });
  return agent;
}
