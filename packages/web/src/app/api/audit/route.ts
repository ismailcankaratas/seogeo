import { isBlockedError, runAudit } from '@seogeo/core';
import { hostKey, robotsPathOf } from '@/lib/normalize';
import { rateLimit } from '@/lib/ratelimit';
import { cacheKey, findCached, saveReport } from '@/lib/store';
import { auditQueue } from '@/lib/queue';
import { checkOptOut, checkTarget, webNetworkPolicy } from '@/lib/safeurl';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** POST { url, device } -> text/event-stream of: context | check | done {id} | error {message} */
export async function POST(req: Request) {
  // Audits are opt-in outside development (SEOGEO_ENABLE_AUDITS=1).
  if (process.env.NODE_ENV !== 'development' && process.env.SEOGEO_ENABLE_AUDITS !== '1') {
    return json({ error: 'audits_disabled' }, 503, { 'cache-control': 'no-store' });
  }
  const body = (await req.json().catch(() => null)) as { url?: unknown; device?: unknown } | null;
  if (!body || typeof body.url !== 'string' || !body.url.trim() || body.url.length > 2048) return json({ error: 'invalid' }, 400);
  const device = body.device === 'desktop' ? 'desktop' : 'mobile';

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
  const target = await checkTarget(body.url);
  if ('error' in target) return json({ error: target.error }, 400);

  const key = cacheKey(target.url, device);
  const cached = await findCached(key);
  if (!cached) {
    // Peek the limits (ip, per target host, global), then the target's opt-out, then record the audit.
    // Order matters: a refusal never burns quota and never costs the third-party site a robots fetch from a throttled client.
    const host = hostKey(target.url);
    const fail = (rl: Extract<ReturnType<typeof rateLimit>, { ok: false }>) =>
      json({ error: 'rate', scope: rl.scope, retryAfterSec: rl.retryAfterSec }, 429, { 'retry-after': String(rl.retryAfterSec), 'cache-control': 'no-store' });
    const peek = rateLimit(ip, host, false);
    if (!peek.ok) return fail(peek);
    if (await checkOptOut(target.url, robotsPathOf(target.url))) return json({ error: 'optout' }, 403, { 'cache-control': 'no-store' });
    const rl = rateLimit(ip, host);
    if (!rl.ok) return fail(rl);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try { controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { /* client gone */ }
      };
      let release: (() => void) | null = null;
      try {
        if (cached) { send('done', { id: cached.id, scores: cached.report.scores, cached: true }); return; }
        release = await auditQueue().acquire(60_000, (position) => send('queued', { position }));
        if (!release) { send('error', { code: 'busy', message: 'busy' }); return; }
        send('started', {});
        for await (const ev of runAudit({ url: target.url, device, network: webNetworkPolicy() })) {
          if (ev.type === 'done') {
            const id = await saveReport(ev.report, key);
            send('done', { id, scores: ev.report.scores });
          } else if (ev.type === 'check') {
            // Slim payload for the live view; the full evidence lives in the saved report.
            const r = ev.result;
            send('check', { id: r.id, group: r.group, title: r.title, status: r.status, summary: r.summary, done: ev.done, total: ev.total });
          } else send('context', ev);
        }
      } catch (e) {
        if (isBlockedError(e)) send('error', { code: 'private', message: 'private' });
        else send('error', { message: (e as Error).message });
      } finally {
        release?.();
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' },
  });
}
