# Contributing to seogeo

Thanks for helping! The fastest way to contribute is **adding a check**. A check is one small file.

## Setup

```bash
git clone <repo> && cd seogeo
npx pnpm@9 install
npx pnpm@9 -r build
npx pnpm@9 test
node packages/cli/dist/index.js example.com
```

Node 22+, pnpm. (Use `pnpm`, not `npm`.)

## Add a check in 3 steps

### 1. Create `packages/core/src/checks/<group>/<id>.ts`

Groups: `seo` (on-page), `geo` (AI-search readiness), `tech` (infrastructure), `perf` (speed).

```ts
import type { Check } from '../../types.js';
import { fail, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'meta-author',            // unique, kebab-case, same as the filename
  group: 'seo',
  title: 'Meta author',
  weight: 0.5,                  // optional, relative weight inside the score (default 1)
  async run(ctx) {
    const author = ctx.$('meta[name="author"]').attr('content');
    if (!author) {
      return warn('No author meta tag', [{ label: 'page', value: ctx.url.toString() }],
        'Add <meta name="author" content="Your Name">.', 70);
    }
    return ok(`Author: ${author}`, [{ label: 'author', value: author }]);
  },
};
```

### 2. Register it in `packages/core/src/checks/index.ts`

Add one `import` and put it in the `ALL_CHECKS` array (order = display order).

### 3. Add a test (if you wrote a parser) and run `pnpm test`

Put pure parsing logic in `packages/core/src/parsers/` so it can be unit-tested without network.

## The result contract

`run(ctx)` returns:

```ts
{
  status: 'pass' | 'warn' | 'fail' | 'info',
  score: number,            // 0-100; ignored for 'info'
  summary: string,          // one line, human readable
  evidence: { label: string; value?: string }[],   // CONCRETE PROOF
  fix?: string,             // what to do (required for warn/fail)
  headline?: string,        // 2-4 words for the shareable one-liner, e.g. "GPTBot blocked"
  data?: unknown,           // machine-readable extras (appear in --json)
}
```

Use the helpers `ok()`, `warn()`, `fail()`, `info()` and `cap()` from `checks/helpers.ts`.

### The quality bar: proof per finding

Never say "some images lack ALT". Say **which** images (full URLs). Never say "AI bots are blocked".
Say **which** bots and **which rule** blocked them. If a user cannot act on the evidence
without opening DevTools, the check is not done yet.

- `info` = neutral facts (counts, lists). They are shown but never affect scores.
- Do not mutate `ctx.$`; load your own copy (`cheerio.load(ctx.html)`) if you need to remove nodes.
- Need more network? Use `ctx.get(url, { ua, method, timeoutMs })` — it never throws.
- Need a rendered DOM? `await ctx.rendered()` (Playwright if installed, otherwise `ok: false`).
- Checks run concurrently with a 45s timeout. A thrown error becomes an `info` result, not a crash.

## The Context

Fetched once per audit: `ctx.url` (final), `redirectChain`, `status`, `headers`, `timings`,
`html`, `$` (cheerio), `rawText` (visible text without JS), `robots`, `sitemap`, `tls`, `dns`, `env`.
See `packages/core/src/types.ts`.

## Scoring

`SEO score` = weighted average of `seo + tech + perf` checks, `GEO score` = weighted average of `geo` checks.
`info` results and `weight: 0` are excluded. Give heavier weights only to things that truly move outcomes.

## Other ways to help

- Better Turkish/other-language heuristics (question words, stopwords) in `parsers/`
- New AI bots in `parsers/robots.ts` (`AI_BOTS`)
- Reproducible bug reports with the URL that broke

## Style

TypeScript strict, ESM, no new heavy dependencies without discussion. The product name lives in
`packages/core/src/config.ts` — never hard-code it elsewhere.
