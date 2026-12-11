import { buildContext, type ContextOptions } from './context.js';
import { ALL_CHECKS } from './checks/index.js';
import { buildReport, type Report } from './report.js';
import type { Check, Context, Device, FinishedCheck, Group } from './types.js';

export type Only = 'seo' | 'geo';
export interface AuditOptions extends ContextOptions {
  only?: Only;
  /** Run only these check ids (used by MCP tools). */
  checkIds?: string[];
  /** Replace the check list (tests / custom setups). */
  checks?: Check[];
  checkTimeoutMs?: number;
}

export type AuditEvent =
  | { type: 'context'; url: string; device: Device; status: number; total: number }
  | { type: 'check'; result: FinishedCheck; done: number; total: number }
  | { type: 'done'; report: Report };

const GROUPS: Record<Only, Group[]> = { seo: ['seo', 'tech', 'perf'], geo: ['geo'] };

export function selectChecks(opts: Pick<AuditOptions, 'only' | 'checkIds' | 'checks'>): Check[] {
  let list = opts.checks ?? ALL_CHECKS;
  if (opts.only) list = list.filter((c) => GROUPS[opts.only!].includes(c.group));
  if (opts.checkIds) list = list.filter((c) => opts.checkIds!.includes(c.id));
  return list;
}

async function runOne(check: Check, ctx: Context, timeoutMs: number): Promise<FinishedCheck> {
  const t0 = performance.now();
  const limit = check.id === 'pagespeed' ? 120_000 : timeoutMs;
  try {
    const r = await Promise.race([
      check.run(ctx),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`timed out after ${limit / 1000}s`)), limit).unref()),
    ]);
    return { ...r, id: check.id, group: check.group, title: check.title, weight: check.weight ?? 1, durationMs: performance.now() - t0 };
  } catch (e) {
    return { status: 'info', score: 100, summary: `Check could not run: ${(e as Error).message}`, evidence: [], id: check.id, group: check.group, title: check.title, weight: 0, durationMs: performance.now() - t0 };
  }
}

/**
 * Streams events: one `context`, then a `check` event per finished check (in completion order),
 * then `done` with the full report.
 */
export async function* runAudit(opts: AuditOptions): AsyncGenerator<AuditEvent> {
  const ctx = await buildContext(opts);
  const checks = selectChecks(opts);
  yield { type: 'context', url: ctx.url.toString(), device: ctx.device, status: ctx.status, total: checks.length };

  const pending = new Map<string, Promise<FinishedCheck>>();
  for (const c of checks) pending.set(c.id, runOne(c, ctx, opts.checkTimeoutMs ?? 45_000));
  const finished: FinishedCheck[] = [];
  while (pending.size) {
    const r = await Promise.race(pending.values());
    pending.delete(r.id);
    finished.push(r);
    yield { type: 'check', result: r, done: finished.length, total: checks.length };
  }
  const order = new Map(checks.map((c, i) => [c.id, i]));
  finished.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  yield { type: 'done', report: buildReport(ctx, finished) };
}

/** Convenience: run everything and return the final report. */
export async function audit(opts: AuditOptions): Promise<Report> {
  let report: Report | undefined;
  for await (const ev of runAudit(opts)) if (ev.type === 'done') report = ev.report;
  return report!;
}
