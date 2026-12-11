import * as cheerio from 'cheerio';
import dns from 'node:dns';
import net from 'node:net';
import tls from 'node:tls';
import { MAX_AUDIT_REQUESTS, USER_AGENTS } from './config.js';
import type { Context, Device, DnsInfo, RenderedPage, SitemapInfo, TlsInfo } from './types.js';
import { fetchChain, httpGet } from './util/http.js';
import { blockedErrorOf, nonPublicIpReason, OPEN_NETWORK, safeLookup, validateUrl, type NetworkPolicy } from './util/netguard.js';
import { renderWithPlaywright } from './util/render.js';
import { visibleText } from './util/text.js';
import { parseRobots } from './parsers/robots.js';

export function normalizeUrl(input: string): string {
  const t = input.trim();
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`;
}

export interface ContextOptions {
  url: string;
  device?: Device;
  env?: Record<string, string | undefined>;
  /**
   * Outbound network policy. `blockPrivate: true` (public deployments) refuses private/internal targets for
   * every request, redirect hop, TLS probe and Playwright subrequest. Default: open (local CLI/MCP use).
   */
  network?: NetworkPolicy;
}

export async function buildContext(opts: ContextOptions): Promise<Context> {
  const device = opts.device ?? 'mobile';
  const ua = USER_AGENTS[device];
  const inputUrl = normalizeUrl(opts.url);
  const env = opts.env ?? process.env;
  const network: NetworkPolicy = { ...OPEN_NETWORK, ...opts.network, budget: opts.network?.budget ?? { used: 0, max: MAX_AUDIT_REQUESTS } };
  const start = validateUrl(inputUrl, network);

  const [main, robotsRes] = await Promise.all([
    fetchChain(inputUrl, { ua, network }).catch((e: Error) => {
      const blocked = blockedErrorOf(e);
      if (blocked) throw blocked;
      throw new Error(`Could not fetch ${inputUrl}: ${String((e as any).cause?.message ?? e.message)}`);
    }),
    httpGet(`${start.origin}/robots.txt`, { ua, network }),
  ]);
  const finalUrl = new URL(main.finalUrl);
  const robotsText = robotsRes.status === 200 && !/<html/i.test(robotsRes.text.slice(0, 500)) ? robotsRes.text : null;

  const [tlsInfo, dnsInfo, dnsMs] = await Promise.all([
    finalUrl.protocol === 'https:' ? probeTls(finalUrl.hostname, Number(finalUrl.port) || 443, network) : Promise.resolve(null),
    resolveDns(finalUrl.hostname),
    timeDnsLookup(finalUrl.hostname),
  ]);

  const sitemap = await probeSitemap(finalUrl, robotsText, ua, network);
  const $ = cheerio.load(main.body);
  let renderedMemo: Promise<RenderedPage> | null = null;

  return {
    inputUrl,
    url: finalUrl,
    device,
    userAgent: ua,
    redirectChain: main.hops,
    status: main.status,
    headers: main.headers,
    timings: { dnsMs, connectMs: tlsInfo ? (tlsInfo as any)._connectMs ?? null : null, ttfbMs: main.ttfbMs, totalMs: main.totalMs },
    html: main.body,
    $,
    rawText: visibleText(main.body),
    robots: { url: `${start.origin}/robots.txt`, status: robotsRes.status || null, text: robotsText },
    sitemap,
    tls: tlsInfo,
    dns: dnsInfo,
    env,
    network,
    get: (url, o = {}) => httpGet(url, { ua, ...o, network }),
    rendered: () => (renderedMemo ??= renderWithPlaywright(finalUrl.toString(), device, network)),
  };
}

async function timeDnsLookup(host: string): Promise<number | null> {
  const t = performance.now();
  try {
    await dns.promises.lookup(host, { all: true });
    return performance.now() - t;
  } catch { return null; }
}

function probeTls(host: string, port: number, network: NetworkPolicy): Promise<TlsInfo | null> {
  return new Promise((resolve) => {
    const bare = host.replace(/^\[|\]$/g, '');
    if (network.blockPrivate && (port !== 443 || (net.isIP(bare) && nonPublicIpReason(bare)))) return resolve(null);
    const t0 = performance.now();
    const sock = tls.connect({
      host: bare, port, servername: net.isIP(bare) ? undefined : bare, rejectUnauthorized: false, timeout: 10_000,
      ...(network.blockPrivate ? { lookup: safeLookup as any } : {}),
    }, () => {
      const cert = sock.getPeerCertificate();
      const connectMs = performance.now() - t0;
      const to = cert?.valid_to ? new Date(cert.valid_to) : null;
      const san = (cert?.subjectaltname ?? '').split(',').map((s) => s.trim().replace(/^DNS:/, '')).filter(Boolean);
      const info: TlsInfo & { _connectMs?: number } = {
        authorized: sock.authorized,
        authError: sock.authorizationError ? String(sock.authorizationError) : undefined,
        hostMatches: cert?.raw ? tls.checkServerIdentity(host, cert) === undefined : false,
        protocol: sock.getProtocol(),
        issuer: cert?.issuer ? (cert.issuer.O ?? cert.issuer.CN ?? null) as string | null : null,
        subject: cert?.subject?.CN ? String(cert.subject.CN) : null,
        validFrom: cert?.valid_from ?? null,
        validTo: cert?.valid_to ?? null,
        daysLeft: to ? Math.floor((to.getTime() - Date.now()) / 86_400_000) : null,
        altNames: san,
      };
      info._connectMs = connectMs;
      sock.end();
      resolve(info);
    });
    sock.on('error', () => resolve(null));
    sock.on('timeout', () => { sock.destroy(); resolve(null); });
  });
}

async function resolveDns(host: string): Promise<DnsInfo> {
  const r = new dns.promises.Resolver({ timeout: 4000, tries: 1 });
  const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => { try { return await p; } catch { return fallback; } };
  const [A, AAAA, CNAME, MX, NS, TXT, CAA] = await Promise.all([
    safe(r.resolve4(host), [] as string[]),
    safe(r.resolve6(host), [] as string[]),
    safe(r.resolveCname(host), [] as string[]),
    safe(r.resolveMx(host).then((m) => m.sort((a, b) => a.priority - b.priority).map((x) => `${x.priority} ${x.exchange}`)), [] as string[]),
    safe(r.resolveNs(host), [] as string[]),
    safe(r.resolveTxt(host).then((t) => t.map((c) => c.join(''))), [] as string[]),
    safe(r.resolveCaa(host).then((c) => c.map((x) => `${x.critical ? 1 : 0} ${('issue' in x ? 'issue ' + x.issue : 'issuewild' in x ? 'issuewild ' + x.issuewild : 'iodef ' + (x as any).iodef)}`)), [] as string[]),
  ]);
  return { A, AAAA, CNAME, MX, NS, TXT, CAA };
}

async function probeSitemap(base: URL, robotsText: string | null, ua: string, network: NetworkPolicy): Promise<SitemapInfo> {
  const declared = robotsText ? parseRobots(robotsText).sitemaps : [];
  const url = declared[0] ?? `${base.origin}/sitemap.xml`;
  const res = await httpGet(url, { ua, maxBytes: 3_000_000, network });
  const info: SitemapInfo = { url, declaredInRobots: declared.length > 0, status: res.status || null, kind: null, urlCount: 0, sample: [] };
  if (res.status !== 200) return info;
  const $ = cheerio.load(res.text, { xmlMode: true });
  const isIndex = $('sitemapindex').length > 0;
  const locs = $(isIndex ? 'sitemap > loc' : 'url > loc').map((_, e) => $(e).text().trim()).get();
  info.kind = isIndex ? 'index' : $('urlset').length ? 'urlset' : 'unknown';
  info.urlCount = locs.length;
  info.sample = locs.slice(0, 5);
  return info;
}
