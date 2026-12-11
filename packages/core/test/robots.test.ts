import { describe, expect, it } from 'vitest';
import { evaluateAiBots, isPathAllowed, groupFor, parseRobots } from '../src/parsers/robots.js';

const verdict = (txt: string | null, token: string, path = '/') => evaluateAiBots(txt, undefined, path).find((v) => v.bot.token === token)!;

describe('robots.txt AI bot parsing', () => {
  it('allows everything with no robots.txt rules', () => {
    expect(verdict('User-agent: *\nDisallow:', 'GPTBot').access).toBe('allowed');
    expect(verdict(null, 'ClaudeBot').access).toBe('allowed');
  });
  it('blocks a specific bot and leaves others allowed', () => {
    const r = 'User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /';
    expect(verdict(r, 'GPTBot')).toMatchObject({ access: 'blocked', via: 'specific', rule: 'Disallow: /' });
    expect(verdict(r, 'ClaudeBot').access).toBe('allowed');
  });
  it('wildcard disallow blocks all AI bots unless they have their own group', () => {
    const r = 'User-agent: *\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /';
    expect(verdict(r, 'PerplexityBot')).toMatchObject({ access: 'blocked', via: 'wildcard' });
    expect(verdict(r, 'OAI-SearchBot').access).toBe('allowed');
  });
  it('handles grouped user-agents, case and comments', () => {
    const r = '# hi\nuser-agent: gptbot\nUser-Agent: CCBot # common crawl\nDisallow: /';
    expect(verdict(r, 'GPTBot').access).toBe('blocked');
    expect(verdict(r, 'CCBot').access).toBe('blocked');
  });
  it('judges the audited URL: sub-path disallows elsewhere stay allowed, listed only as a secondary note', () => {
    expect(verdict('User-agent: ClaudeBot\nDisallow: /private/', 'ClaudeBot')).toMatchObject({ access: 'allowed', restricted: ['/private/'] });
    expect(verdict('User-agent: ClaudeBot\nDisallow: /private/', 'ClaudeBot', '/private/x')).toMatchObject({ access: 'blocked', rule: 'Disallow: /private/', restricted: [] });
  });
  it('a real-world SaaS robots.txt (Allow: / plus app paths) allows the home page for every AI bot', () => {
    const r = 'User-Agent: *\nAllow: /\nDisallow: /app\nDisallow: /login\nDisallow: /api\n\nSitemap: https://x.com/sitemap.xml';
    const all = evaluateAiBots(r, undefined, '/');
    expect(all.every((v) => v.access === 'allowed')).toBe(true);
    expect(all[0]).toMatchObject({ path: '/', rule: 'Allow: /', via: 'wildcard', restricted: ['/app', '/login', '/api'] });
    expect(verdict(r, 'GPTBot', '/pricing').access).toBe('allowed');
    expect(verdict(r, 'GPTBot', '/app/settings')).toMatchObject({ access: 'blocked', rule: 'Disallow: /app' });
    expect(verdict(r, 'GPTBot', '/login?next=/')).toMatchObject({ access: 'blocked', rule: 'Disallow: /login' });
  });
  it('never returns a "partial" verdict', () => {
    const r = 'User-agent: *\nDisallow: /a\nDisallow: /b\n\nUser-agent: GPTBot\nDisallow: /';
    for (const v of evaluateAiBots(r)) expect(['allowed', 'blocked']).toContain(v.access);
  });
  it('longest match wins, allow wins ties, wildcards and $ work', () => {
    const g = groupFor(parseRobots('User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /*.pdf$'), 'x').group;
    expect(isPathAllowed(g, '/a/b/c').allowed).toBe(true);
    expect(isPathAllowed(g, '/a/z').allowed).toBe(false);
    expect(isPathAllowed(g, '/doc.pdf').allowed).toBe(false);
    expect(isPathAllowed(g, '/doc.pdf?x').allowed).toBe(true);
  });
  it('collects Sitemap lines and classifies bots', () => {
    const p = parseRobots('Sitemap: https://x.com/s.xml\nUser-agent: *\nDisallow:');
    expect(p.sitemaps).toEqual(['https://x.com/s.xml']);
    expect(verdict(null, 'OAI-SearchBot').bot.kind).toBe('search');
    expect(verdict(null, 'GPTBot').bot.kind).toBe('training');
    expect(verdict(null, 'ChatGPT-User').bot.kind).toBe('user');
  });
});
