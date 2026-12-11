<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/seogeo-logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/seogeo-logo-light.svg">
    <img alt="seogeo" src="assets/brand/seogeo-logo-light.svg" width="316" height="72">
  </picture>
</h1>

**Open-source SEO + GEO audit. Are you visible to Google _and_ to ChatGPT, Claude and Perplexity?**

```bash
pnpm dlx seogeo example.com
```

Every SEO tool tells you about title tags. None of them tell you that **GPTBot gets a 403 from your CDN**,
or that **only 18% of your page exists without JavaScript** — which is exactly what most AI crawlers see.
seogeo does, and it shows the proof for every finding: the actual images missing ALT, the actual bots
blocked, the actual text a crawler reads.

## Why GEO matters now

People increasingly ask an AI instead of opening ten blue links. AI answers cite a handful of sources.
Whether you're one of them depends on things classic SEO audits ignore:

- **Can the bot get in?** robots.txt rules per AI crawler _and_ a real HTTP request with each bot's user-agent (WAF/CDN blocks).
- **Can it read you?** Most AI crawlers don't run JavaScript. If your content is client-rendered, you are an empty page.
- **Can it trust and quote you?** Entity clarity (Organization schema, `sameAs`, author, dates) and answer-ready content (question headings, answer-first paragraphs, stats, citations).

## The signature: AI's-eye view

```
  ┌─ AI's-eye view ─ what GPTBot & ClaudeBot see without running JavaScript
  │ 18% of your content is visible   ████░░░░░░░░░░░░░░░░░░░░
  │
  │ RAW HTML  “This domain is for use in documentation examples without needing permission…”
  │ RENDERED  “This domain is for use in documentation examples … هذا النطاق مُخصص للاستخدام في أمثلة التوثيق”
  └──────────────────────────────────────────────────────────────────────
```

And a shareable one-liner for every audit:

```
seogeo: SEO 64 · GEO 39 — 18% visible without JS
```

## Install & use

```bash
pnpm dlx seogeo example.com                 # run once
pnpm add -g seogeo && seogeo example.com    # or install

seogeo example.com --device desktop
seogeo example.com --only geo               # only the AI-search checks
seogeo example.com --json > report.json     # full structured report
seogeo example.com --fail-under 70          # exit 1 in CI if a score < 70
seogeo example.com --block-private          # refuse private/internal targets (untrusted URLs)
seogeo example.com -v                       # show evidence for passing checks too
```

Exact rendered-vs-raw comparison needs Playwright (optional). Without it seogeo falls back to a
heuristic and says so:

```bash
pnpm add playwright && npx playwright install chromium
```

### Optional environment variables

| Variable | Enables |
| --- | --- |
| `ANTHROPIC_API_KEY` | AI content review (E-E-A-T, intent, readability, action plan in the page's language) and the **AI visibility probe** (infers your brand, asks 5 realistic buyer questions, reports if you and which competitors are mentioned — a single-model estimate, clearly labelled). |
| `PAGESPEED_API_KEY` | Higher quota for Google PageSpeed Insights (works without a key at low quota). |

## MCP server (Claude Desktop, Cursor, any MCP client)

Tools: `audit_url`, `check_ai_crawlers`, `compare_ai_view`.

```json
{
  "mcpServers": {
    "seogeo": {
      "command": "npx",
      "args": ["-y", "@seogeo/mcp"],
      "env": { "ANTHROPIC_API_KEY": "optional" }
    }
  }
}
```

Then ask: _"Can ChatGPT and Claude crawl webrazzi.com? What do they actually see?"_

## Example output (trimmed)

```
  seogeo · https://webrazzi.com/ · mobile · HTTP 200

  SEO                               GEO
   87 / 100                          91 / 100

  2 errors  ·  9 opportunities  ·  25 strong signals  ·  9 info

  seogeo: SEO 87 · GEO 91

  GEO · AI search readiness ─────────────────────────────
   PASS  AI crawler access (robots.txt) — All major AI search and training crawlers are allowed
   PASS  AI's-eye view — 95% of content is visible without JavaScript
   WARN  Citability — 60/100 — 4 question headings, 11 stats, 7 citations, no FAQPage schema
   WARN  llms.txt — No llms.txt
  SEO · on-page ─────────────────────────────────────────
   FAIL  Heading structure — No H1 heading
         • H2: Yapay zeka çağında kazanan meslekler …
   WARN  Images: ALT text — 3 of 61 images have no alt attribute
         • https://…/image.jpg: missing alt
  Technical ─────────────────────────────────────────────
   FAIL  Security headers — 0/5 security headers present
```

## What it checks

| Group | Check | What you get |
| --- | --- | --- |
| **GEO** | AI crawler access | Allow/block per bot (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, CCBot, Bytespider, meta-externalagent), training vs search/answer, consequences |
| **GEO** | AI bots: real HTTP | Fetches your page as GPTBot / OAI-SearchBot / ClaudeBot / PerplexityBot to catch CDN/WAF 403s and challenge pages |
| **GEO** | AI's-eye view | % of content visible without JS, raw vs rendered text |
| **GEO** | llms.txt | Presence and format validity (with an honest note on adoption) |
| **GEO** | Entity clarity | Organization/Person/LocalBusiness schema, `sameAs`, logo, About/Contact, author, dates |
| **GEO** | Citability | Question headings, answer-first paragraphs, lists/tables, stats, citations, FAQ schema, paragraph lengths |
| **GEO** | LLM review + visibility probe | _Optional_, needs `ANTHROPIC_API_KEY` |
| SEO | Meta title / description, canonical, meta robots + X-Robots-Tag, hreflang, lang, charset, viewport | Length rules, conflicts |
| SEO | Open Graph & Twitter Card | Every tag listed |
| SEO | Headings | Full ordered outline, H1 count, long/empty/skipped |
| SEO | Images | Missing ALT (URL list), missing width/height, lazy loading |
| SEO | Links | Internal/external counts, empty hrefs, empty anchors, external dofollow list, `_blank` without noopener |
| SEO | Structured data | JSON-LD / microdata / RDFa types, parse errors |
| SEO | Content | Word count, keyword frequency (Turkish + English stopwords), iframes, tables |
| Tech | Redirects, HTTPS/SSL, domain age/expiry (RDAP), DNS summary | Chains, cert days left, host match |
| Tech | Security headers, robots.txt, sitemap | HSTS, XFO, nosniff, Referrer-Policy, CSP |
| Tech | Server timing, compression, cache headers, page size & code-to-text | DNS/TLS/TTFB/total |
| Tech | Favicon & icons, 404 behaviour (soft-404 detection), Googlebot accessibility | Status/robots/canonical/noindex conflicts |
| Perf | Google PageSpeed Insights | Perf / SEO / a11y / best-practices, LCP, CLS, TBT |

**Turkish support:** keyword analysis uses Turkish + English stopwords with locale-aware lowercasing, and
question detection / citability heuristics understand Turkish (`nedir`, `nasıl`, `…mı/mi`), plus Turkish
About/Contact link detection (`hakkımızda`, `iletişim`) and dates.

## Use as a library

```ts
import { runAudit } from '@seogeo/core';

for await (const ev of runAudit({ url: 'example.com', device: 'mobile' })) {
  if (ev.type === 'check') console.log(ev.result.status, ev.result.title);  // streams as checks finish
  if (ev.type === 'done') console.log(ev.report.summaryLine);
}
```

## Web UI

`packages/web` is a Next.js app: paste a URL, watch the checks stream in live (Server-Sent Events), then share the report link.

```bash
pnpm install && pnpm -r build     # core must be built first
pnpm dev:web                      # http://localhost:3210
```

- Reports are saved as JSON in `packages/web/.data/reports/` (gitignored); `/r/<id>` is the shareable page and `/r/<id>/opengraph-image` the share card.
- In production the audit endpoint is opt-in (`SEOGEO_ENABLE_AUDITS=1`). Do not expose the development server through a proxy or tunnel.
- Report links are not access controls. Do not submit private or token-bearing URLs.
- UI languages: English and Turkish (`?lang=tr`). Identity (colors, fonts) lives in `packages/web/src/app/theme.css`.
- Env: `NEXT_PUBLIC_SITE_URL` (absolute URLs for OG tags), `SEOGEO_DATA_DIR`.
- The web app audits with `network: { blockPrivate: true }`: every request, redirect hop, TLS probe and
  Playwright subrequest is checked and connects only to the public IP that was validated (no DNS rebinding).
  `SEOGEO_ALLOW_PRIVATE=1` turns this off (local development only). MCP: `SEOGEO_BLOCK_PRIVATE=1`.

## Contributing

Adding a check is one small file. See **[CONTRIBUTING.md](./CONTRIBUTING.md)**.

## Honest limits

- The AI visibility probe asks one model, without web search. It is an estimate, not a measurement of ChatGPT, Perplexity or Google AI Overviews.
- No major AI provider has confirmed that it reads `llms.txt`; we flag it as an optional, cheap bet.
- Blocking _training_ bots is a legitimate choice. seogeo only fails you for blocking _search/answer_ bots.

## License

MIT
