import type { Check } from '../../types.js';
import { evaluateAiBots } from '../../parsers/robots.js';
import { fail, info, ok, warn } from '../helpers.js';

export const check: Check = {
  id: 'ai-crawlers', group: 'geo', title: 'AI crawler access (robots.txt)', weight: 4,
  async run({ robots, url }) {
    const verdicts = evaluateAiBots(robots.text, undefined, url.pathname + url.search);
    const why = (v: (typeof verdicts)[number]) =>
      v.rule ? ` (${v.rule}${v.via === 'wildcard' ? ' via *' : ''})` : v.via === 'none' ? ' (no rule → default allow)' : '';
    const others = (v: (typeof verdicts)[number]) =>
      v.restricted.length ? `; other paths disallowed: ${v.restricted.slice(0, 5).join(', ')}${v.restricted.length > 5 ? ` +${v.restricted.length - 5}` : ''}` : '';
    const ev = verdicts.map((v) => ({
      label: `${v.bot.token} [${v.bot.kind}]`,
      value: `${v.access.toUpperCase()} for ${v.path}${why(v)}${others(v)} — ${v.bot.vendor}: ${v.bot.purpose}`,
    }));
    const blocked = verdicts.filter((v) => v.access === 'blocked');
    const blockedSearch = blocked.filter((v) => v.bot.kind !== 'training');
    const blockedTrain = blocked.filter((v) => v.bot.kind === 'training');
    const data = { robotsFound: robots.text !== null, path: url.pathname + url.search, verdicts: verdicts.map((v) => ({ bot: v.bot.token, kind: v.bot.kind, access: v.access, rule: v.rule, restricted: v.restricted })) };
    if (robots.text === null) return info('No robots.txt — every AI crawler is allowed by default', ev, { data });
    if (blockedSearch.length) {
      return fail(`${blockedSearch.map((b) => b.bot.token).join(', ')} blocked — this page cannot be cited or fetched live by those AI assistants`, ev,
        `Allow search/answer bots (${blockedSearch.map((b) => b.bot.token).join(', ')}) in robots.txt. Blocking training bots is a separate, legitimate choice; blocking search bots removes you from AI answers.`,
        Math.max(0, 70 - blockedSearch.length * 20), { headline: `${blockedSearch[0]!.bot.token} blocked`, data });
    }
    if (blockedTrain.length) {
      return warn(`Training bots blocked (${blockedTrain.map((b) => b.bot.token).join(', ')}); search/answer bots allowed`, ev,
        'This is a valid opt-out of model training and keeps you citable. Just be sure it is deliberate: GPTBot/ClaudeBot blocks do not remove you from live AI search.', 85, { data });
    }
    return ok('All major AI search and training crawlers are allowed', ev, { data });
  },
};
