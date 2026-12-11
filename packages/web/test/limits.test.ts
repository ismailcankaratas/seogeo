import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isOptedOut } from '@seogeo/core';
import { cacheKey } from '../src/lib/store';
import { canonicalUrl, hostKey, robotsPathOf } from '../src/lib/normalize';
import { checkLimits, createRateLimiter, type Limiters } from '../src/lib/ratelimit';

const mk = (ip = 10, host = 5, global = 150): Limiters => {
  const d = mkdtempSync(path.join(tmpdir(), 'lim-'));
  return { ip: createRateLimiter(path.join(d, 'a.json'), ip), host: createRateLimiter(path.join(d, 'b.json'), host), global: createRateLimiter(path.join(d, 'c.json'), global) };
};

describe('hostKey', () => {
  it.each([['https://WWW.Example.com/a?b=1', 'example.com'], ['http://example.com./', 'example.com'], ['https://blog.example.com', 'blog.example.com']])('%s', (u, k) => expect(hostKey(u)).toBe(k));
});

describe('cache key normalisation', () => {
  const same = ['https://example.com', 'https://example.com/', 'https://EXAMPLE.com/#top', 'https://example.com/?utm_source=x&utm_medium=y', 'https://example.com/?fbclid=1#a'];
  it('root variants collapse', () => { const k = new Set(same.map((u) => cacheKey(u, 'mobile'))); expect(k.size).toBe(1); });
  it('path variants collapse', () => expect(cacheKey('https://a.com/blog/?utm_campaign=z', 'mobile')).toBe(cacheKey('https://A.com/blog#x', 'mobile')));
  it('real params stay, order-insensitive', () => { expect(canonicalUrl('https://a.com/p?b=2&a=1')).toBe(canonicalUrl('https://a.com/p?a=1&b=2&utm_x=1')); expect(canonicalUrl('https://a.com/p?a=1')).not.toBe(canonicalUrl('https://a.com/p?a=2')); });
  it('device and www stay distinct', () => { expect(cacheKey('https://a.com', 'mobile')).not.toBe(cacheKey('https://a.com', 'desktop')); expect(cacheKey('https://www.a.com', 'mobile')).not.toBe(cacheKey('https://a.com', 'mobile')); });
});

describe('combined limits', () => {
  it('per-host: 6th fresh audit of one host is refused, another host is fine', () => {
    const l = mk();
    for (let i = 0; i < 5; i++) expect(checkLimits(l, `ip${i}`, 'example.com', 1000 + i).ok).toBe(true);
    const r = checkLimits(l, 'ip9', 'example.com', 2000);
    expect(r).toMatchObject({ ok: false, scope: 'host' });
    expect((r as { retryAfterSec: number }).retryAfterSec).toBeGreaterThan(3000);
    expect(checkLimits(l, 'ip9', 'other.com', 2000).ok).toBe(true);
    expect(checkLimits(l, 'ip9', 'example.com', 1000 + 3600_000 + 1).ok).toBe(true); // window slides
  });
  it('global cap', () => {
    const l = mk(1000, 1000, 3);
    for (let i = 0; i < 3; i++) expect(checkLimits(l, 'a', `h${i}.com`, 1000).ok).toBe(true);
    expect(checkLimits(l, 'b', 'new.com', 1000)).toMatchObject({ ok: false, scope: 'global' });
  });
  it('per-IP still applies', () => { const l = mk(2); checkLimits(l, 'a', 'x.com', 1); checkLimits(l, 'a', 'y.com', 2); expect(checkLimits(l, 'a', 'z.com', 3)).toMatchObject({ ok: false, scope: 'ip' }); });
  it('a refusal or a peek does not consume other quotas', () => {
    const l = mk(1, 5, 150);
    expect(checkLimits(l, 'a', 'x.com', 1, false).ok).toBe(true); // peek
    expect(checkLimits(l, 'a', 'x.com', 2).ok).toBe(true);
    expect(checkLimits(l, 'a', 'x.com', 3).ok).toBe(false); // ip refused...
    for (let i = 0; i < 4; i++) expect(checkLimits(l, `b${i}`, 'x.com', 4 + i).ok).toBe(true); // ...so host still had 4 left
    expect(checkLimits(l, 'c', 'x.com', 9)).toMatchObject({ ok: false, scope: 'host' });
  });
});

describe('robots opt-out for seogeo', () => {
  it('Disallow: / for seogeo', () => expect(isOptedOut('User-agent: seogeo\nDisallow: /', '/').optedOut).toBe(true));
  it('case-insensitive token, path-specific', () => {
    const t = 'User-Agent: SeoGeo\nDisallow: /private';
    expect(isOptedOut(t, '/private/x').optedOut).toBe(true);
    expect(isOptedOut(t, '/public').optedOut).toBe(false);
  });
  it('wildcard rules are not an opt-out', () => expect(isOptedOut('User-agent: *\nDisallow: /', '/').optedOut).toBe(false));
  it('empty / missing / Allow', () => {
    expect(isOptedOut(null).optedOut).toBe(false);
    expect(isOptedOut('User-agent: seogeo\nDisallow:').optedOut).toBe(false);
    expect(isOptedOut('User-agent: seogeo\nDisallow: /\nAllow: /open', '/open/a').optedOut).toBe(false);
  });
  it('robotsPathOf keeps the query', () => expect(robotsPathOf('https://a.com/x/y?z=1#h')).toBe('/x/y?z=1'));
});
