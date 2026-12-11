#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { PRODUCT, audit, toMarkdown } from '@seogeo/core';

const server = new McpServer({ name: PRODUCT.name, version: PRODUCT.version });
const device = z.enum(['mobile', 'desktop']).default('mobile').describe('Device profile to audit with');
const url = z.string().describe('URL or domain, e.g. example.com');

// SEOGEO_BLOCK_PRIVATE=1 refuses private/internal targets (recommended when the MCP client audits untrusted URLs).
const network = { blockPrivate: process.env.SEOGEO_BLOCK_PRIVATE === '1' };
const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });
const err = (e: unknown) => ({ isError: true, content: [{ type: 'text' as const, text: `Error: ${(e as Error).message}` }] });

server.tool('audit_url',
  'Full SEO + GEO audit of a URL: scores, per-check findings with concrete evidence, AI crawler access, AI\'s-eye view and top fixes.',
  { url, device, only: z.enum(['seo', 'geo']).optional().describe('Limit to SEO (incl. technical/perf) or GEO checks'), format: z.enum(['markdown', 'json']).default('markdown') },
  async ({ url, device, only, format }) => {
    try {
      const r = await audit({ url, device, only, network });
      return text(format === 'json' ? JSON.stringify(r, null, 2) : toMarkdown(r));
    } catch (e) { return err(e); }
  });

server.tool('check_ai_crawlers',
  'Check whether AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, …) may access a site: robots.txt rules per bot (training vs search/answer) plus a real HTTP test with bot user-agents.',
  { url },
  async ({ url }) => {
    try {
      const r = await audit({ url, checkIds: ['ai-crawlers', 'ai-bot-http'], network });
      return text(toMarkdown(r, { maxEvidence: 40 }));
    } catch (e) { return err(e); }
  });

server.tool('compare_ai_view',
  'Compare what AI crawlers see (raw HTML text, no JavaScript) with the rendered page. Returns % of content visible without JS and both text snippets. Uses Playwright if installed, otherwise a heuristic.',
  { url, device },
  async ({ url, device }) => {
    try {
      const r = await audit({ url, device, checkIds: ['ai-eye-view'], network });
      return text(JSON.stringify({ summary: r.results[0]?.summary, aiView: r.aiView }, null, 2));
    } catch (e) { return err(e); }
  });

await server.connect(new StdioServerTransport());
