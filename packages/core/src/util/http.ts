import type { HttpResult, Hop } from '../types.js';

export const DEFAULT_TIMEOUT = 20_000;

export async function httpGet(
  url: string,
  opts: { ua?: string; method?: string; timeoutMs?: number; follow?: boolean; headers?: Record<string, string>; maxBytes?: number } = {},
): Promise<HttpResult> {
  const start = performance.now();
  try {
    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      redirect: opts.follow === false ? 'manual' : 'follow',
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT),
      headers: { 'user-agent': opts.ua ?? 'seogeo', accept: '*/*', ...opts.headers },
    });
    let text = '';
    if ((opts.method ?? 'GET') !== 'HEAD') text = await readCapped(res, opts.maxBytes ?? 5_000_000);
    return { ok: res.ok, status: res.status, headers: headersOf(res), text, finalUrl: res.url || url, ms: performance.now() - start };
  } catch (e) {
    return { ok: false, status: 0, headers: {}, text: '', finalUrl: url, ms: performance.now() - start, error: String((e as Error)?.cause ?? e) };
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
  opts: { ua?: string; maxHops?: number; timeoutMs?: number; readBody?: boolean } = {},
): Promise<ChainResult> {
  const hops: Hop[] = [];
  let current = url;
  const t0 = performance.now();
  for (let i = 0; i <= (opts.maxHops ?? 10); i++) {
    const hopStart = performance.now();
    const res = await fetch(current, {
      redirect: 'manual',
      signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT),
      headers: {
        'user-agent': opts.ua ?? 'seogeo',
        accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        'accept-language': 'en;q=0.9,tr;q=0.8',
        'accept-encoding': 'gzip, deflate, br',
      },
    });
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
