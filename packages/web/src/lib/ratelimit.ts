import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { dataDir } from './datadir';

const WINDOW_MS = 60 * 60 * 1000;

export interface Limiter { check(ip: string, now?: number): { ok: boolean; retryAfterSec: number } }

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
    check(ip, now = Date.now()) {
      const h = load();
      const list = (h[ip] ?? []).filter((t) => now - t < WINDOW_MS);
      if (list.length >= limit) {
        h[ip] = list;
        return { ok: false, retryAfterSec: Math.ceil((list[0]! + WINDOW_MS - now) / 1000) };
      }
      list.push(now);
      h[ip] = list;
      for (const k of Object.keys(h)) if (!h[k]!.some((t) => now - t < WINDOW_MS)) delete h[k];
      flush();
      return { ok: true, retryAfterSec: 0 };
    },
  };
}

let shared: Limiter | null = null;
export function rateLimit(ip: string) {
  shared ??= createRateLimiter(path.join(dataDir(), 'ratelimit.json'), Number(process.env.SEOGEO_RATE_LIMIT ?? 10));
  return shared.check(ip);
}
