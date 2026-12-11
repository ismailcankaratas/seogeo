import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dataDir } from './datadir';

const WINDOW_MS = 60 * 60 * 1000;

export interface Limiter {
  /** commit=false only peeks: nothing is recorded. */
  check(key: string, now?: number, commit?: boolean): { ok: boolean; retryAfterSec: number };
}

/** Per-IP sliding window persisted to a JSON file so restarts do not reset it. */
export function createRateLimiter(file: string, limit: number): Limiter {
  let hits: Record<string, number[]> | null = null;
  const load = () => {
    if (hits) return hits;
    try { hits = JSON.parse(readFileSync(file, 'utf8')); } catch { hits = {}; }
    return hits!;
  };
  const flush = () => {
    try {
      mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(hits));
      renameSync(tmp, file);
    } catch { /* best effort */ }
  };
  return {
    check(ip, now = Date.now(), commit = true) {
      const h = load();
      const list = (h[ip] ?? []).filter((t) => now - t < WINDOW_MS);
      if (list.length >= limit) {
        h[ip] = list;
        return { ok: false, retryAfterSec: Math.ceil((list[0]! + WINDOW_MS - now) / 1000) };
      }
      if (!commit) return { ok: true, retryAfterSec: 0 };
      list.push(now);
      h[ip] = list;
      for (const k of Object.keys(h)) if (!h[k]!.some((t) => now - t < WINDOW_MS)) delete h[k];
      flush();
      return { ok: true, retryAfterSec: 0 };
    },
  };
}

export type LimitScope = 'ip' | 'host' | 'global';
export type LimitResult = { ok: true } | { ok: false; scope: LimitScope; retryAfterSec: number };

const envNum = (name: string, def: number) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : def; };
export const LIMITS = {
  perIp: () => envNum('SEOGEO_RATE_LIMIT', 10),
  perHost: () => envNum('SEOGEO_HOST_LIMIT', 5),
  global: () => envNum('MAX_AUDITS_PER_HOUR', 150),
};

export interface Limiters { ip: Limiter; host: Limiter; global: Limiter }

/** Fresh audits only (callers skip cache hits). Peeks every limiter first so a refusal never burns another quota. */
export function checkLimits(l: Limiters, ip: string, host: string, now = Date.now(), commit = true): LimitResult {
  const order: Array<[LimitScope, Limiter, string]> = [['ip', l.ip, ip], ['host', l.host, host], ['global', l.global, 'all']];
  for (const [scope, lim, key] of order) {
    const r = lim.check(key, now, false);
    if (!r.ok) return { ok: false, scope, retryAfterSec: r.retryAfterSec };
  }
  if (commit) for (const [, lim, key] of order) lim.check(key, now, true);
  return { ok: true };
}

let shared: Limiters | null = null;
export function limiters(): Limiters {
  const d = dataDir();
  return (shared ??= {
    ip: createRateLimiter(path.join(d, 'ratelimit.json'), LIMITS.perIp()),
    host: createRateLimiter(path.join(d, 'ratelimit-host.json'), LIMITS.perHost()),
    global: createRateLimiter(path.join(d, 'ratelimit-global.json'), LIMITS.global()),
  });
}
export const rateLimit = (ip: string, host: string, commit = true) => checkLimits(limiters(), ip, host, Date.now(), commit);
