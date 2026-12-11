#!/usr/bin/env node
import { parseArgs } from 'node:util';
import pc from 'picocolors';
import { PRODUCT, runAudit, type FinishedCheck, type Group, type Report } from '@seogeo/core';

const HELP = `
${PRODUCT.name} — ${PRODUCT.tagline}

Usage:  ${PRODUCT.name} <url> [options]

Options:
  --device <mobile|desktop>   Device profile (default: mobile)
  --only <seo|geo>            Run only SEO (+tech/perf) or only GEO checks
  --json                      Print the full structured report as JSON
  -v, --verbose               Show evidence for passing checks too
  --fail-under <n>            Exit 1 if any score is below n (CI)
  --block-private             Refuse private/loopback/internal targets, incl. redirects
                              and rendered subrequests (use when auditing untrusted URLs)
  -h, --help / --version

Env: ANTHROPIC_API_KEY enables the LLM review + AI visibility probe.
     PAGESPEED_API_KEY raises the Google PageSpeed quota.
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    device: { type: 'string', default: 'mobile' }, only: { type: 'string' }, json: { type: 'boolean', default: false },
    verbose: { type: 'boolean', short: 'v', default: false }, 'fail-under': { type: 'string' },
    'block-private': { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h', default: false }, version: { type: 'boolean', default: false },
  },
});

if (values.version) { console.log(PRODUCT.version); process.exit(0); }
if (values.help || !positionals[0]) { console.log(HELP); process.exit(values.help ? 0 : 2); }
if (!['mobile', 'desktop'].includes(values.device!)) { console.error('--device must be mobile or desktop'); process.exit(2); }
if (values.only && !['seo', 'geo'].includes(values.only)) { console.error('--only must be seo or geo'); process.exit(2); }

const tty = !!process.stderr.isTTY && !values.json;
const W = Math.min(process.stdout.columns || 100, 100);

const badge = {
  pass: pc.bgGreen(pc.black(' PASS ')), warn: pc.bgYellow(pc.black(' WARN ')),
  fail: pc.bgRed(pc.white(pc.bold(' FAIL '))), info: pc.bgBlue(pc.white(' INFO ')),
} as const;
const GROUP_TITLE: Record<Group, string> = { geo: 'GEO · AI search readiness', seo: 'SEO · on-page', tech: 'Technical', perf: 'Performance' };

const bar = (n: number, w = 20) => {
  const f = Math.round((n / 100) * w);
  const col = n >= 80 ? pc.green : n >= 50 ? pc.yellow : pc.red;
  return col('█'.repeat(f)) + pc.dim('░'.repeat(w - f));
};
const col = (n: number | null) => (n === null ? pc.dim : n >= 80 ? pc.green : n >= 50 ? pc.yellow : pc.red);
const wrap = (s: string, width: number, indent: string) => {
  const out: string[] = []; let line = '';
  for (const w of s.split(/\s+/)) { if ((line + ' ' + w).length > width && line) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }
  if (line) out.push(line);
  return out.map((l) => indent + l).join('\n');
};

function big(label: string, n: number | null): string[] {
  const c = col(n);
  const v = n === null ? ' n/a' : String(n).padStart(3);
  return [pc.bold(label), c(pc.bold(`${v}`)) + pc.dim(' / 100'), n === null ? '' : bar(n, 18)];
}

function printReport(r: Report) {
  const o = (s = '') => process.stdout.write(s + '\n');
  o();
  o(`  ${pc.bold(pc.cyan(PRODUCT.name))} ${pc.dim('·')} ${r.url} ${pc.dim(`· ${r.device} · HTTP ${r.httpStatus}`)}`);
  o();
  const s = big('SEO', r.scores.seo), g = big('GEO', r.scores.geo);
  const pad = (t: string, n: number) => t + ' '.repeat(Math.max(0, n - t.replace(/\x1b\[[0-9;]*m/g, '').length));
  for (let i = 0; i < 3; i++) o(`  ${pad(s[i]!, 34)}${g[i]}`);
  o();
  o(`  ${pc.red(pc.bold(String(r.totals.errors)))} errors  ${pc.dim('·')}  ${pc.yellow(pc.bold(String(r.totals.opportunities)))} opportunities  ${pc.dim('·')}  ${pc.green(pc.bold(String(r.totals.strong)))} strong signals  ${pc.dim('·')}  ${pc.blue(String(r.totals.info))} info`);
  o();
  o('  ' + pc.bold(r.summaryLine));
  o();

  if (r.aiView) {
    const a = r.aiView;
    const c = col(a.visiblePct);
    o(pc.dim('  ┌─ ') + pc.bold("AI's-eye view") + pc.dim(` ─ what GPTBot & ClaudeBot see without running JavaScript${a.method === 'heuristic' ? ' (estimate)' : ''}`));
    o(pc.dim('  │ ') + `${c(pc.bold(a.visiblePct + '%'))} of your content is visible   ${bar(a.visiblePct, 24)}`);
    o(pc.dim('  │'));
    o(pc.dim('  │ ') + pc.dim('RAW HTML  ') + pc.italic(`“${a.rawSnippet.slice(0, 200) || '(nothing)'}”`));
    if (a.renderedSnippet !== null) o(pc.dim('  │ ') + pc.dim('RENDERED  ') + pc.italic(`“${a.renderedSnippet.slice(0, 200)}”`));
    if (a.note) o(wrap(a.note, W - 8, pc.dim('  │ ') + pc.dim('')));
    o(pc.dim('  └' + '─'.repeat(W - 4)));
    o();
  }

  for (const grp of ['geo', 'seo', 'tech', 'perf'] as Group[]) {
    const rs = r.results.filter((x) => x.group === grp);
    if (!rs.length) continue;
    o(`  ${pc.bold(GROUP_TITLE[grp])} ${pc.dim('─'.repeat(Math.max(2, W - GROUP_TITLE[grp].length - 5)))}`);
    for (const x of rs) printCheck(x, o);
    o();
  }

  if (r.topFixes.length) {
    o(`  ${pc.bold('Top fixes')} ${pc.dim('─'.repeat(W - 14))}`);
    r.topFixes.forEach((f, i) => {
      o(`  ${pc.bold(pc.magenta(String(i + 1)))}  ${pc.bold(f.title)} ${pc.dim(`[${f.group.toUpperCase()}]`)}`);
      o(wrap(f.fix, W - 8, '     '));
    });
    o();
  }
  o('  ' + pc.dim(r.summaryLine));
  o();
}

function printCheck(x: FinishedCheck, o: (s?: string) => void) {
  o(`  ${badge[x.status]} ${pc.bold(x.title)} ${pc.dim('—')} ${x.summary.length > W - x.title.length - 16 ? x.summary.slice(0, W - x.title.length - 17) + '…' : x.summary}`);
  const show = x.status !== 'pass' && x.status !== 'info' || values.verbose;
  if (show && x.evidence.length) {
    const max = values.verbose ? 60 : 8;
    for (const e of x.evidence.slice(0, max)) {
      const v = e.value ? `${pc.dim(':')} ${e.value.length > W - e.label.length - 12 ? e.value.slice(0, W - e.label.length - 13) + '…' : e.value}` : '';
      o(`         ${pc.dim('•')} ${pc.dim(e.label.length > 70 ? e.label.slice(0, 69) + '…' : e.label)}${v}`);
    }
    if (x.evidence.length > max) o(pc.dim(`         … ${x.evidence.length - max} more (use --json or -v)`));
  }
}

async function main() {
  const url = positionals[0]!;
  let report: Report | undefined;
  try {
    for await (const ev of runAudit({ url, device: values.device as 'mobile' | 'desktop', only: values.only as 'seo' | 'geo' | undefined, network: { blockPrivate: values['block-private']! } })) {
      if (ev.type === 'context' && tty) process.stderr.write(pc.dim(`  fetching ${ev.url} · running ${ev.total} checks\n`));
      if (ev.type === 'check' && tty) {
        const icon = { pass: pc.green('✓'), warn: pc.yellow('!'), fail: pc.red('✗'), info: pc.blue('i') }[ev.result.status];
        process.stderr.write(`\r\x1b[K  ${pc.dim(`[${ev.done}/${ev.total}]`)} ${icon} ${ev.result.title}`);
      }
      if (ev.type === 'done') report = ev.report;
    }
  } catch (e) {
    if (tty) process.stderr.write('\r\x1b[K');
    console.error(pc.red(`\n  ✗ ${(e as Error).message}\n`));
    process.exit(1);
  }
  if (tty) process.stderr.write('\r\x1b[K');
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else printReport(report!);
  const min = values['fail-under'] ? Number(values['fail-under']) : null;
  if (min !== null && [report!.scores.seo, report!.scores.geo].some((s) => s !== null && s < min)) process.exit(1);
}

main();
