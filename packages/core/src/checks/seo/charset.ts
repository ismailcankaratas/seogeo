import type { Check } from '../../types.js';
import { ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'charset', group: 'seo', title: 'Character encoding', weight: 0.5,
  async run({ $, headers }) {
    const meta = $('meta[charset]').attr('charset') ?? /charset=([\w-]+)/i.exec($('meta[http-equiv="Content-Type" i]').attr('content') ?? '')?.[1];
    const hdr = /charset=([\w-]+)/i.exec(headers['content-type'] ?? '')?.[1];
    const ev = [{ label: 'meta charset', value: meta ?? '(none)' }, { label: 'Content-Type header', value: headers['content-type'] ?? '(none)' }];
    const found = meta ?? hdr;
    if (!found) return warn('No charset declared', ev, 'Add <meta charset="utf-8"> as the first element in <head>.', 55);
    if (!/utf-?8/i.test(found)) return warn(`Charset is ${found}, not UTF-8`, ev, 'Use UTF-8 (essential for Turkish and other non-ASCII text).', 55);
    return ok('UTF-8 declared', ev);
  },
};
