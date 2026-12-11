const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = Number(process.env.SEOGEO_RATE_LIMIT ?? 10);
const hits = new Map<string, number[]>();

/** Simple per-IP sliding window, in memory (resets on restart). */
export function rateLimit(ip: string): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= LIMIT) {
    hits.set(ip, list);
    return { ok: false, retryAfterSec: Math.ceil((list[0]! + WINDOW_MS - now) / 1000) };
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return { ok: true, retryAfterSec: 0 };
}
