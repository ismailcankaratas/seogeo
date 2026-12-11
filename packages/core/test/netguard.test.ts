import dns from 'node:dns';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fetch as undiciFetch } from 'undici';
import {
  blockedHostnameReason, isBlockedError, nonPublicIpReason, safeDispatcher, safeLookup, validateUrl,
} from '../src/util/netguard.js';
import { fetchFollow, fetchHop, httpGet } from '../src/util/http.js';
import { buildContext } from '../src/context.js';

const ON = { blockPrivate: true };
const OFF = { blockPrivate: false };
const blocked = (u: string) => { try { validateUrl(u, ON); return false; } catch (e) { return isBlockedError(e); } };

describe('nonPublicIpReason (IPv4)', () => {
  const priv = [
    '0.0.0.0', '0.1.2.3', '10.0.0.1', '10.255.255.255', '100.64.0.1', '100.127.255.255', '127.0.0.1', '127.255.0.9',
    '169.254.169.254', '172.16.0.1', '172.31.255.255', '192.0.0.8', '192.0.2.1', '192.88.99.1', '192.168.1.1',
    '198.18.0.1', '198.19.255.255', '198.51.100.7', '203.0.113.9', '224.0.0.1', '239.255.255.250', '240.0.0.1', '255.255.255.255',
  ];
  const pub = ['1.1.1.1', '8.8.8.8', '100.63.255.255', '100.128.0.0', '172.15.255.255', '172.32.0.0', '192.169.0.1', '198.17.255.255', '198.20.0.0', '223.255.255.255', '104.21.3.4'];
  it.each(priv)('%s is blocked', (ip) => expect(nonPublicIpReason(ip)).not.toBeNull());
  it.each(pub)('%s is public', (ip) => expect(nonPublicIpReason(ip)).toBeNull());
});

describe('nonPublicIpReason (IPv6)', () => {
  const priv = [
    '::', '::1', '[::1]', 'fc00::1', 'fd12:3456::1', 'fe80::1', 'fe80::1%en0', 'febf::1', 'ff02::1', '2001:db8::1', '64:ff9b::7f00:1',
    '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:10.0.0.1', '::ffff:169.254.169.254', '::127.0.0.1', '0:0:0:0:0:ffff:192.168.0.1',
    '2002:7f00:0001::1', '2002:a9fe:a9fe::',
  ];
  const pub = ['2606:4700::1111', '2001:4860:4860::8888', '::ffff:8.8.8.8', '2002:0808:0808::1'];
  it.each(priv)('%s is blocked', (ip) => expect(nonPublicIpReason(ip)).not.toBeNull());
  it.each(pub)('%s is public', (ip) => expect(nonPublicIpReason(ip)).toBeNull());
});

describe('blockedHostnameReason', () => {
  it.each(['localhost', 'LOCALHOST.', 'foo.localhost', 'metadata.google.internal', 'seogeo.railway.internal', 'printer.local', 'router.home.arpa', 'intranet'])(
    '%s is blocked', (h) => expect(blockedHostnameReason(h)).not.toBeNull());
  it.each(['example.com', 'lethiring.com', 'internal.example.com', 'local.news'])('%s is allowed', (h) => expect(blockedHostnameReason(h)).toBeNull());
});

describe('validateUrl', () => {
  it('canonicalizes numeric IPv4 tricks and blocks them', () => {
    for (const u of ['http://2130706433', 'http://0x7f.1', 'http://127.1', 'http://0177.0.0.1', 'http://0x7f000001/', 'http://017700000001', 'http://127.0.0.1.', 'http://[::ffff:127.0.0.1]/', 'http://[::1]:80/'])
      expect(blocked(u), u).toBe(true);
  });
  it('blocks metadata, internal names, schemes, credentials and odd ports', () => {
    for (const u of [
      'http://169.254.169.254/latest/meta-data/', 'http://seogeo.railway.internal', 'http://localhost:3000', 'file:///etc/passwd',
      'ftp://example.com/', 'gopher://example.com/', 'http://user:pw@example.com/', 'http://example.com:8080/', 'https://example.com:22/',
    ]) expect(blocked(u), u).toBe(true);
  });
  it('allows normal public URLs', () => {
    for (const u of ['https://example.com/', 'http://example.com:80/x', 'https://example.com:443/', 'https://8.8.8.8/']) expect(blocked(u), u).toBe(false);
  });
  it('only enforces the scheme when blockPrivate is off', () => {
    expect(() => validateUrl('http://127.0.0.1:3000/', OFF)).not.toThrow();
    expect(() => validateUrl('file:///etc/passwd', OFF)).toThrow();
  });
});

describe('safeLookup (DNS rebinding / mixed answers)', () => {
  afterEach(() => vi.restoreAllMocks());
  const mockDns = (addrs: { address: string; family: number }[]) =>
    vi.spyOn(dns, 'lookup').mockImplementation(((_h: string, _o: unknown, cb: (e: null, a: typeof addrs) => void) => cb(null, addrs)) as any);
  const run = (host: string, all = true) => new Promise<{ err: unknown; res: unknown }>((r) => safeLookup(host, { all }, (err, res) => r({ err, res })));

  it('rejects if ANY resolved address is private', async () => {
    mockDns([{ address: '93.184.216.34', family: 4 }, { address: '127.0.0.1', family: 4 }]);
    expect(isBlockedError((await run('rebind.example')).err)).toBe(true);
  });
  it('returns exactly the checked public addresses', async () => {
    mockDns([{ address: '93.184.216.34', family: 4 }]);
    const { err, res } = await run('ok.example');
    expect(err).toBeNull();
    expect(res).toEqual([{ address: '93.184.216.34', family: 4 }]);
  });
  it('blocks internal hostnames without resolving', async () => {
    const spy = mockDns([{ address: '8.8.8.8', family: 4 }]);
    expect(isBlockedError((await run('x.railway.internal')).err)).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('redirect re-validation (every hop)', () => {
  // Fake hop: "public.example" answers with a redirect to whatever ?to= says.
  const fakeHop: typeof fetchHop = async (url) => {
    const u = new URL(String(url));
    const to = u.searchParams.get('to');
    return new Response(to ? null : 'ok', { status: to ? 302 : 200, headers: to ? { location: to } : {} });
  };
  const follow = (to: string) => fetchFollow(`https://public.example/?to=${encodeURIComponent(to)}`, {}, ON, 10, fakeHop);

  it.each(['http://127.0.0.1/', 'http://2130706433/', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]/', 'http://localhost/', 'http://seogeo.railway.internal/', 'http://example.com:6379/', 'file:///etc/passwd', 'http://u:p@example.com/'])(
    'redirect to %s is blocked', async (to) => {
      await expect(follow(to)).rejects.toSatisfy(isBlockedError);
    });
  it('allows a redirect to another public URL', async () => {
    const r = await follow('https://other.example/');
    expect(r.url).toBe('https://other.example/');
    expect(r.res.status).toBe(200);
  });
  it('caps redirect loops', async () => {
    const loop: typeof fetchHop = async () => new Response(null, { status: 301, headers: { location: 'https://public.example/' } });
    await expect(fetchFollow('https://public.example/', {}, ON, 10, loop)).rejects.toThrow(/Too many redirects/);
  });
});

describe('integration: local server redirecting to 127.0.0.1', () => {
  let target: http.Server, redirector: http.Server, targetUrl = '', redirUrl = '';
  beforeAll(async () => {
    target = http.createServer((_q, s) => { s.writeHead(200, { 'content-type': 'text/html' }); s.end('<html><body><h1>secret</h1></body></html>'); });
    await new Promise<void>((r) => target.listen(0, '127.0.0.1', r));
    targetUrl = `http://127.0.0.1:${(target.address() as AddressInfo).port}/`;
    redirector = http.createServer((_q, s) => { s.writeHead(302, { location: targetUrl }); s.end(); });
    await new Promise<void>((r) => redirector.listen(0, '127.0.0.1', r));
    redirUrl = `http://127.0.0.1:${(redirector.address() as AddressInfo).port}/start`;
  });
  afterAll(() => { target.close(); redirector.close(); });

  it('is allowed when blockPrivate is off', async () => {
    const r = await httpGet(redirUrl, { network: OFF });
    expect(r.status).toBe(200);
    expect(r.text).toContain('secret');
    expect(r.finalUrl).toBe(targetUrl);
  });
  it('is blocked when blockPrivate is on', async () => {
    const r = await httpGet(redirUrl, { network: ON });
    expect(r.status).toBe(0);
    expect(r.blocked).toBe(true);
    expect(r.text).toBe('');
  });
  it('buildContext refuses the audit with a BlockedTargetError', async () => {
    await expect(buildContext({ url: redirUrl, network: ON })).rejects.toSatisfy(isBlockedError);
  });
  it('the dispatcher itself refuses private IPs even if URL validation is bypassed', async () => {
    const e = await undiciFetch(targetUrl, { dispatcher: safeDispatcher() }).then(() => null, (x) => x);
    expect(isBlockedError(e)).toBe(true);
  });
  it('the dispatcher refuses a hostname whose DNS answer is private (rebinding)', async () => {
    const spy = vi.spyOn(dns, 'lookup').mockImplementation(((_h: string, _o: unknown, cb: any) => cb(null, [{ address: '127.0.0.1', family: 4 }])) as any);
    try {
      const e = await undiciFetch('http://rebind.example/', { dispatcher: safeDispatcher() }).then(() => null, (x) => x);
      expect(isBlockedError(e)).toBe(true);
    } finally { spy.mockRestore(); }
  });
});
