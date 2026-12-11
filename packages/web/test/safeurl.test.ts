import { describe, expect, it } from 'vitest';
import { checkTarget, webNetworkPolicy } from '../src/lib/safeurl';

describe('web checkTarget (fast pre-check)', () => {
  it.each(['http://127.0.0.1', 'localhost:3000', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]', 'http://2130706433', 'http://0x7f.1', 'http://seogeo.railway.internal', 'http://user:pw@example.com', 'http://example.com:8080'])(
    '%s -> private', async (u) => expect(await checkTarget(u)).toEqual({ error: 'private' }));
  it.each(['ftp://example.com', 'not a url', 'intranet'])('%s -> invalid', async (u) => expect(await checkTarget(u)).toEqual({ error: 'invalid' }));
  it('blocks private networks by default', () => expect(webNetworkPolicy().blockPrivate).toBe(true));
});
