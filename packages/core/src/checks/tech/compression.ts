import type { Check } from '../../types.js';
import { info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'compression', group: 'tech', title: 'Compression', weight: 1,
  async run({ headers, html }) {
    const enc = headers['content-encoding'];
    const size = Buffer.byteLength(html);
    const ev = [{ label: 'Content-Encoding', value: enc ?? 'none' }, { label: 'HTML size (decoded)', value: `${(size / 1024).toFixed(1)} KB` }];
    if (enc && /br|gzip|zstd|deflate/.test(enc)) return ok(`HTML is compressed with ${enc}`, ev);
    if (size < 2048) return info('Not compressed, but the document is tiny', ev);
    return warn('HTML is served uncompressed', ev, 'Enable Brotli or gzip on your server/CDN.', 40);
  },
};
