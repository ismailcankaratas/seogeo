import { runAudit } from '@seogeo/core';
import { rateLimit } from '@/lib/ratelimit';
import { saveReport } from '@/lib/store';
import { checkTarget } from '@/lib/safeurl';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** POST { url, device } -> text/event-stream of: context | check | done {id} | error {message} */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { url?: unknown; device?: unknown } | null;
  if (!body || typeof body.url !== 'string' || !body.url.trim() || body.url.length > 2048) return json({ error: 'invalid' }, 400);
  const device = body.device === 'desktop' ? 'desktop' : 'mobile';

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
  const rl = rateLimit(ip);
  if (!rl.ok) return json({ error: 'rate', retryAfterSec: rl.retryAfterSec }, 429, { 'retry-after': String(rl.retryAfterSec) });

  const target = await checkTarget(body.url);
  if ('error' in target) return json({ error: target.error }, 400);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try { controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { /* client gone */ }
      };
      try {
        for await (const ev of runAudit({ url: target.url, device })) {
          if (ev.type === 'done') {
            const id = await saveReport(ev.report);
            send('done', { id, scores: ev.report.scores });
          } else if (ev.type === 'check') {
            // Slim payload for the live view; the full evidence lives in the saved report.
            const r = ev.result;
            send('check', { id: r.id, group: r.group, title: r.title, status: r.status, summary: r.summary, done: ev.done, total: ev.total });
          } else send('context', ev);
        }
      } catch (e) {
        send('error', { message: (e as Error).message });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' },
  });
}
