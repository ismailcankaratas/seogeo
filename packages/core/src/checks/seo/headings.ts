import type { Check } from '../../types.js';
import { parseHeadings, HEADING_MAX } from '../../parsers/headings.js';
import { cap, fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'headings', group: 'seo', title: 'Heading structure', weight: 2,
  async run({ $ }) {
    const h = parseHeadings($);
    const ev = cap(h.list.map((x) => ({ label: `H${x.level}`, value: x.text || '(empty)' })), 60);
    if (h.h1Count === 0) return fail('No H1 heading', ev, 'Add exactly one H1 describing the page.', 15);
    const issues: string[] = [];
    if (h.h1Count > 1) issues.push(`${h.h1Count} H1s`);
    if (h.empty.length) issues.push(`${h.empty.length} empty heading(s)`);
    if (h.tooLong.length) issues.push(`${h.tooLong.length} heading(s) over ${HEADING_MAX} chars`);
    if (h.skipped.length) issues.push(`${h.skipped.length} skipped level(s) e.g. H${h.skipped[0]!.from}→H${h.skipped[0]!.to}`);
    if (issues.length) return warn(issues.join('; '), ev, 'Use one H1, keep headings under 70 chars, and do not skip levels.', Math.max(40, 90 - issues.length * 15));
    return ok(`One H1 and a clean hierarchy (${h.list.length} headings)`, ev);
  },
};
