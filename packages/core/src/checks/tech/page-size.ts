import type { Check } from '../../types.js';
import { visibleText } from '../../util/text.js';
import { info, warn } from '../helpers.js';

export const check: Check = {
  id: 'page-size', group: 'tech', title: 'Page size & code-to-text ratio', weight: 0.5,
  async run({ html, rawText }) {
    const size = Buffer.byteLength(html), text = Buffer.byteLength(rawText || visibleText(html));
    const ratio = size ? (text / size) * 100 : 0;
    const ev = [{ label: 'HTML size', value: `${(size / 1024).toFixed(1)} KB` }, { label: 'visible text', value: `${(text / 1024).toFixed(1)} KB` }, { label: 'text-to-code ratio', value: `${ratio.toFixed(1)}%` }];
    const issues = [];
    if (size > 500 * 1024) issues.push('HTML over 500 KB');
    if (ratio < 10 && size > 5000) issues.push(`text is only ${ratio.toFixed(1)}% of the HTML`);
    return issues.length ? warn(issues.join('; '), ev, 'Trim inline scripts/styles and markup bloat; move code to cached external files.', 60) : info(`${(size / 1024).toFixed(1)} KB HTML, ${ratio.toFixed(1)}% text`, ev);
  },
};
