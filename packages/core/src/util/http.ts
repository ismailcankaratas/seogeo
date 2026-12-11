import { fetch as undiciFetch } from 'undici';
import type { HttpResult, Hop } from '../types.js';
import { BOT_UA } from '../config.js';
import { blockedErrorOf, OPEN_NETWORK, safeDispatcher, validateUrl, type NetworkPolicy } from './netguard.js';

export const DEFAULT_TIMEOUT = 20_000;

export const MAX_REDIRECTS = 10;

/**
 * One request hop (never follows redirects). The URL is validated against `policy` first; with
 * blockPrivate the request goes through the SSRF-safe dispatcher, which re-checks the resolved IPs.
 */
export async function fetchHop(url: string | URL, init: RequestInit = {}, policy: NetworkPolicy = OPEN_NETWORK): Promise<Response> {
  const u = validateUrl(url, policy);
  if (policy.budget && ++policy.budget.used > policy.budget.max) throw new Error(`Request budget exceeded (max ${policy.budget.max} requests per audit)`);
  return (await undiciFetch(u, {
    ...(init as any),
    redirect: 'manual',
    ...(policy.blockPrivate ? { dispatcher: safeDispatcher() } : {}),
  })) as unknown as Response;
}

/** Follows redirects manually (max MAX_REDIRECTS), validating every hop. */
export async function fetchFollow(
  url: string,
  init: RequestInit = {},
  policy: NetworkPolicy = OPEN_NETWORK,
  maxHops = MAX_REDIRECTS,
  hop: typeof fetchHop = fetchHop,
): Promise<{ res: Response; url: string }> {
  let current = url;
  let method = (init.method ?? 'GET').toUpperCase();
  for (let i = 0; i <= maxHops; i++) {
    validateUrl(current, policy); // every hop: scheme, credentials, port, internal host / literal IP
    const res = await hop(current, { ...init, method }, policy);
    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location && res.status !== 304) {
      await res.body?.cancel().catch(() => {});
      current = new URL(location, current).toString();
      if (res.status === 303 && method !== 'HEAD') method = 'GET';
      continue;
    }
    return { res, url: current };
  }
  throw new Error(`Too many redirects (>${maxHops}) starting at ${url}`);
}

export async function httpGet(
  url: string,
  opts: { ua?: string; method?: string; timeoutMs?: number; follow?: boolean; headers?: Record<string, string>; maxBytes?: number; network?: NetworkPolicy } = {},
): Promise<HttpResult> {
  const start = performance.now();
  try {
    const init: RequestInit = {
      method: opts.method ?? 'GET',
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT),
      headers: { 'user-agent': opts.ua ?? BOT_UA, accept: '*/*', ...opts.headers },
    };
    const { res, url: finalUrl } = opts.follow === false
      ? { res: await fetchHop(url, init, opts.network), url }
      : await fetchFollow(url, init, opts.network);
    let text = '';
    if ((opts.method ?? 'GET') !== 'HEAD') text = await readCapped(res, opts.maxBytes ?? 5_000_000);
    else await res.body?.cancel().catch(() => {});
    return { ok: res.ok, status: res.status, headers: headersOf(res), text, finalUrl, ms: performance.now() - start };
  } catch (e) {
    const blocked = blockedErrorOf(e);
    return { ok: false, status: 0, headers: {}, text: '', finalUrl: url, ms: performance.now() - start, error: blocked ? blocked.message : String((e as Error)?.cause ?? e), ...(blocked ? { blocked: true } : {}) };
  }
}

async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size > max) { await reader.cancel(); break; }
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function headersOf(res: Response): Record<string, string> {
  const out: Record<string, string> = {};
  res.headers.forEach((v, k) => (out[k.toLowerCase()] = v));
  return out;
}

export interface ChainResult {
  hops: Hop[];
  finalUrl: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  ttfbMs: number;
  totalMs: number;
}

/** Follow redirects manually so we can record the chain. Throws only on network failure of the first hop. */
export async function fetchChain(
  url: string,
  opts: { ua?: string; maxHops?: number; timeoutMs?: number; readBody?: boolean; network?: NetworkPolicy } = {},
): Promise<ChainResult> {
  const hops: Hop[] = [];
  let current = url;
  const t0 = performance.now();
  for (let i = 0; i <= (opts.maxHops ?? MAX_REDIRECTS); i++) {
    const hopStart = performance.now();
    const res = await fetchHop(current, {
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT),
      headers: {
        'user-agent': opts.ua ?? BOT_UA,
        accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        'accept-language': 'en;q=0.9,tr;q=0.8',
        'accept-encoding': 'gzip, deflate, br',
      },
    }, opts.network);
    const ttfb = performance.now() - hopStart;
    const location = res.headers.get('location') ?? undefined;
    if (res.status >= 300 && res.status < 400 && location) {
      hops.push({ url: current, status: res.status, location });
      await res.body?.cancel();
      current = new URL(location, current).toString();
      continue;
    }
    const body = opts.readBody === false ? '' : await readCapped(res, 8_000_000);
    if (opts.readBody === false) await res.body?.cancel();
    hops.push({ url: current, status: res.status });
    return { hops, finalUrl: current, status: res.status, headers: headersOf(res), body, ttfbMs: ttfb, totalMs: performance.now() - hopStart };
  }
  throw new Error(`Too many redirects (>${opts.maxHops ?? 10}) starting at ${url}`);
}

/** Naive registrable domain (handles common 2-level public suffixes). */
export function registrableDomain(host: string): string {
  const parts = host.replace(/\.$/, '').split('.');
  if (parts.length <= 2) return host;
  const sld = ['com', 'org', 'net', 'gov', 'edu', 'co', 'ac', 'gen', 'web', 'info', 'biz', 'k12'];
  const last2 = parts.slice(-2);
  if (last2[1]!.length === 2 && sld.includes(last2[0]!)) return parts.slice(-3).join('.');
  return last2.join('.');
}
