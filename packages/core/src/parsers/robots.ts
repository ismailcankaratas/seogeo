export interface RobotsRule { type: 'allow' | 'disallow'; path: string }
export interface RobotsGroup { agents: string[]; rules: RobotsRule[] }
export interface ParsedRobots { groups: RobotsGroup[]; sitemaps: string[] }

export function parseRobots(text: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let cur: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === 'sitemap') { if (value) sitemaps.push(value); continue; }
    if (key === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if ((key === 'allow' || key === 'disallow') && cur) cur.rules.push({ type: key, path: value });
  }
  return { groups, sitemaps };
}

/** Pick the group that applies to a bot: exact product-token match first, else `*`. */
export function groupFor(robots: ParsedRobots, bot: string): { group: RobotsGroup | null; via: 'specific' | 'wildcard' | 'none' } {
  const token = bot.toLowerCase();
  const specific = robots.groups.filter((g) => g.agents.includes(token));
  if (specific.length) return { group: merge(specific), via: 'specific' };
  const star = robots.groups.filter((g) => g.agents.includes('*'));
  if (star.length) return { group: merge(star), via: 'wildcard' };
  return { group: null, via: 'none' };
}

const merge = (gs: RobotsGroup[]): RobotsGroup => ({ agents: gs.flatMap((g) => g.agents), rules: gs.flatMap((g) => g.rules) });

function toRegex(path: string): RegExp {
  const esc = path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp('^' + esc.replace(/\\\$$/, '$'));
}

/** Google-style evaluation: longest matching rule wins; allow wins ties. Empty Disallow = allow all. */
export function isPathAllowed(group: RobotsGroup | null, path: string): { allowed: boolean; rule?: RobotsRule } {
  if (!group) return { allowed: true };
  let best: RobotsRule | undefined;
  for (const r of group.rules) {
    if (r.path === '') continue;
    if (!toRegex(r.path).test(path)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.type === 'allow')) best = r;
  }
  if (!best) return { allowed: true };
  return { allowed: best.type === 'allow', rule: best };
}

export type BotKind = 'training' | 'search' | 'user';
export interface AiBot { token: string; vendor: string; kind: BotKind; purpose: string }

export const AI_BOTS: AiBot[] = [
  { token: 'GPTBot', vendor: 'OpenAI', kind: 'training', purpose: 'Collects content to train OpenAI models' },
  { token: 'OAI-SearchBot', vendor: 'OpenAI', kind: 'search', purpose: 'Indexes pages for ChatGPT search results and citations' },
  { token: 'ChatGPT-User', vendor: 'OpenAI', kind: 'user', purpose: 'Fetches a page live when a ChatGPT user asks about it' },
  { token: 'ClaudeBot', vendor: 'Anthropic', kind: 'training', purpose: 'Collects content to train Claude models' },
  { token: 'Claude-SearchBot', vendor: 'Anthropic', kind: 'search', purpose: 'Indexes pages to improve Claude search answers' },
  { token: 'Claude-User', vendor: 'Anthropic', kind: 'user', purpose: 'Fetches a page live when a Claude user asks about it' },
  { token: 'PerplexityBot', vendor: 'Perplexity', kind: 'search', purpose: 'Indexes pages for Perplexity answers and citations' },
  { token: 'Perplexity-User', vendor: 'Perplexity', kind: 'user', purpose: 'Fetches a page live when a Perplexity user asks about it' },
  { token: 'Google-Extended', vendor: 'Google', kind: 'training', purpose: 'Controls use of your content for Gemini training/grounding (does not affect Google Search)' },
  { token: 'Applebot-Extended', vendor: 'Apple', kind: 'training', purpose: 'Controls use of your content for Apple AI training' },
  { token: 'CCBot', vendor: 'Common Crawl', kind: 'training', purpose: 'Open web crawl widely used as LLM training data' },
  { token: 'Bytespider', vendor: 'ByteDance', kind: 'training', purpose: 'Collects content for ByteDance AI models' },
  { token: 'meta-externalagent', vendor: 'Meta', kind: 'training', purpose: 'Collects content to train Meta AI models' },
];

/** Access for the audited URL only. Sub-path rules elsewhere on the site never turn this into "partial". */
export type BotAccess = 'allowed' | 'blocked';
export interface BotVerdict {
  bot: AiBot;
  access: BotAccess;
  via: 'specific' | 'wildcard' | 'none';
  /** The path (+ query) that was evaluated. */
  path: string;
  /** The rule that decided for this path, if any (e.g. "Disallow: /" or "Allow: /blog"). */
  rule?: string;
  /** Secondary note: other Disallow paths in the bot's group that do not apply to this URL. */
  restricted: string[];
}

/**
 * Per AI bot: may it fetch `path` (the audited URL) according to robots.txt?
 * Other disallowed paths are reported separately in `restricted` and do not change `access`.
 */
export function evaluateAiBots(robotsText: string | null, bots: AiBot[] = AI_BOTS, path = '/'): BotVerdict[] {
  const parsed = parseRobots(robotsText ?? '');
  const target = path.startsWith('/') ? path : `/${path}`;
  return bots.map((bot) => {
    const { group, via } = groupFor(parsed, bot.token);
    const res = isPathAllowed(group, target);
    const rule = res.rule ? `${res.rule.type === 'allow' ? 'Allow' : 'Disallow'}: ${res.rule.path}` : undefined;
    const restricted = [...new Set(
      (group?.rules ?? []).filter((r) => r.type === 'disallow' && r.path !== '' && r !== res.rule).map((r) => r.path),
    )];
    return { bot, access: res.allowed ? ('allowed' as const) : ('blocked' as const), via, path: target, rule, restricted };
  });
}

/** Product token site owners use to opt out of seogeo (`User-agent: seogeo`). */
export const OPT_OUT_TOKEN = 'seogeo';

/**
 * Opt-out check for the seogeo tool itself. Only a group that names `seogeo` explicitly counts
 * (a blanket `User-agent: *` rule is not an opt-out aimed at us; the audit reports on it instead).
 */
export function isOptedOut(robotsText: string | null | undefined, path = '/'): { optedOut: boolean; rule?: string } {
  if (!robotsText) return { optedOut: false };
  const { group, via } = groupFor(parseRobots(robotsText), OPT_OUT_TOKEN);
  if (via !== 'specific') return { optedOut: false };
  const res = isPathAllowed(group, path.startsWith('/') ? path : `/${path}`);
  return res.allowed ? { optedOut: false } : { optedOut: true, rule: res.rule ? `Disallow: ${res.rule.path}` : undefined };
}
