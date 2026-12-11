import type { CheckResult, EvidenceItem } from '../types.js';

type Extra = Pick<CheckResult, 'headline' | 'data'>;

export const ok = (summary: string, evidence: EvidenceItem[] = [], extra: Extra = {}): CheckResult => ({
  status: 'pass', score: 100, summary, evidence, ...extra,
});
export const warn = (summary: string, evidence: EvidenceItem[], fix: string, score = 60, extra: Extra = {}): CheckResult => ({
  status: 'warn', score, summary, evidence, fix, ...extra,
});
export const fail = (summary: string, evidence: EvidenceItem[], fix: string, score = 20, extra: Extra = {}): CheckResult => ({
  status: 'fail', score, summary, evidence, fix, ...extra,
});
/** Neutral result: shown but excluded from scores and totals. */
export const info = (summary: string, evidence: EvidenceItem[] = [], extra: Extra = {}): CheckResult => ({
  status: 'info', score: 100, summary, evidence, ...extra,
});

/** Cap long evidence lists so reports stay readable. */
export function cap(items: EvidenceItem[], max = 25): EvidenceItem[] {
  if (items.length <= max) return items;
  return [...items.slice(0, max), { label: `… and ${items.length - max} more` }];
}

export const clip = (s: string, n = 120) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
