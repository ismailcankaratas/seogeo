import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cacheKey } from '../src/lib/store';
import { createRateLimiter } from '../src/lib/ratelimit';
import { createQueue } from '../src/lib/queue';

describe('cacheKey', () => {
  it('normalizes host case, trailing slash and hash', () => {
    expect(cacheKey('https://Example.com/a/#x', 'mobile')).toBe(cacheKey('https://example.com/a', 'mobile'));
    expect(cacheKey('https://example.com/', 'mobile')).not.toBe(cacheKey('https://example.com/', 'desktop'));
  });
});

describe('rate limiter', () => {
  it('limits per IP and survives a restart', () => {
    const f = path.join(mkdtempSync(path.join(tmpdir(), 'rl-')), 'rl.json');
    const a = createRateLimiter(f, 2);
    expect(a.check('1.1.1.1', 1000).ok).toBe(true);
    expect(a.check('1.1.1.1', 2000).ok).toBe(true);
    const b = createRateLimiter(f, 2); // "restart"
    expect(b.check('1.1.1.1', 3000).ok).toBe(false);
    expect(b.check('2.2.2.2', 3000).ok).toBe(true);
    expect(b.check('1.1.1.1', 3000 + 3600_000).ok).toBe(true);
  });
});

describe('queue', () => {
  it('queues beyond max and times out', async () => {
    const q = createQueue(1);
    const r1 = await q.acquire(50);
    expect(r1).toBeTruthy();
    expect(await q.acquire(20)).toBeNull();
    const p = q.acquire(500);
    r1!();
    expect(await p).toBeTruthy();
  });
});
