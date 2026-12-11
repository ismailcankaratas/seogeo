import { PRODUCT } from './config.js';
import type { AiViewData } from './checks/geo/ai-eye-view.js';
import type { Context, Device, FinishedCheck, Group } from './types.js';

export interface Fix { id: string; title: string; group: Group; status: string; fix: string; impact: number }
export interface Report {
  product: string;
  version: string;
  url: string;
  requestedUrl: string;
  device: Device;
  generatedAt: string;
  httpStatus: number;
  scores: { seo: number | null; geo: number | null };
  totals: { opportunities: number; errors: number; strong: number; info: number };
  aiView: AiViewData | null;
  summaryLine: string;
  topFixes: Fix[];
  results: FinishedCheck[];
}

const SEO_GROUPS: Group[] = ['seo', 'tech', 'perf'];

export function weightedScore(results: FinishedCheck[], groups: Group[]): number | null {
  const rs = results.filter((r) => groups.includes(r.group) && r.status !== 'info' && r.weight > 0);
  const w = rs.reduce((a, r) => a + r.weight, 0);
  if (!w) return null;
  return Math.round(rs.reduce((a, r) => a + r.score * r.weight, 0) / w);
}

export function buildReport(ctx: Context, results: FinishedCheck[]): Report {
  const totals = {
    errors: results.filter((r) => r.status === 'fail').length,
    opportunities: results.filter((r) => r.status === 'warn').length,
    strong: results.filter((r) => r.status === 'pass').length,
    info: results.filter((r) => r.status === 'info').length,
  };
  const scores = { seo: weightedScore(results, SEO_GROUPS), geo: weightedScore(results, ['geo']) };
  const topFixes: Fix[] = results
    .filter((r) => (r.status === 'fail' || r.status === 'warn') && r.fix)
    .map((r) => ({ id: r.id, title: r.title, group: r.group, status: r.status, fix: r.fix!, impact: (100 - r.score) * Math.max(r.weight, 0.5) * (r.group === 'geo' ? 1.15 : 1) }))
    // errors always outrank warnings, so the page's real errors lead the list
    .sort((a, b) => (a.status === b.status ? b.impact - a.impact : a.status === 'fail' ? -1 : 1))
    .slice(0, 5);
  const aiView = (results.find((r) => r.id === 'ai-eye-view')?.data as AiViewData | undefined) ?? null;
  return {
    product: PRODUCT.name, version: PRODUCT.version, url: ctx.url.toString(), requestedUrl: ctx.inputUrl, device: ctx.device,
    generatedAt: new Date().toISOString(), httpStatus: ctx.status, scores, totals, aiView,
    summaryLine: summaryLine(scores, results), topFixes, results,
  };
}

/** `seogeo: SEO 84 · GEO 41 — GPTBot blocked, 23% visible without JS` */
export function summaryLine(scores: { seo: number | null; geo: number | null }, results: FinishedCheck[]): string {
  const parts = [scores.seo !== null ? `SEO ${scores.seo}` : null, scores.geo !== null ? `GEO ${scores.geo}` : null].filter(Boolean).join(' · ');
  const heads = results.filter((r) => r.headline && (r.status === 'fail' || r.status === 'warn')).sort((a, b) => a.score - b.score).slice(0, 3).map((r) => r.headline!);
  return `${PRODUCT.name}: ${parts}${heads.length ? ` — ${heads.join(', ')}` : ''}`;
}

const ICON = { pass: '✅', warn: '⚠️', fail: '❌', info: 'ℹ️' } as const;

/** Compact Markdown rendering (used by the MCP server). */
export function toMarkdown(r: Report, opts: { maxEvidence?: number } = {}): string {
  const n = opts.maxEvidence ?? 6;
  const out: string[] = [`# ${PRODUCT.name} report: ${r.url}`, '', `**${r.summaryLine}**`, '',
    `Scores: SEO ${r.scores.seo ?? 'n/a'}/100 · GEO ${r.scores.geo ?? 'n/a'}/100 — ${r.totals.errors} errors, ${r.totals.opportunities} opportunities, ${r.totals.strong} strong signals (${r.device})`, ''];
  if (r.aiView) out.push(`AI's-eye view: ${r.aiView.visiblePct}% of content visible without JS (${r.aiView.method})`, '');
  if (r.topFixes.length) out.push('## Top fixes', ...r.topFixes.map((f, i) => `${i + 1}. **${f.title}** — ${f.fix}`), '');
  for (const g of ['geo', 'seo', 'tech', 'perf'] as Group[]) {
    const rs = r.results.filter((x) => x.group === g);
    if (!rs.length) continue;
    out.push(`## ${g.toUpperCase()}`);
    for (const x of rs) {
      out.push(`- ${ICON[x.status]} **${x.title}** — ${x.summary}`);
      if (x.status !== 'pass') for (const e of x.evidence.slice(0, n)) out.push(`    - ${e.label}${e.value ? `: ${e.value}` : ''}`);
    }
    out.push('');
  }
  return out.join('\n');
}
