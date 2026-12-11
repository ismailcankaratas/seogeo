import { AI_BOTS, type FinishedCheck } from '@seogeo/core';
import type { Dict } from '@/lib/i18n';
import { HandArrow, Icon, Kicker } from './ui';

/** `partial` only exists in reports saved before the per-URL fix; for the audited URL it meant "allowed". */
interface Verdict { bot: string; kind: 'training' | 'search' | 'user'; access: 'allowed' | 'blocked' | 'partial'; rule?: string; restricted?: string[] }

export function Crawlers({ check, t }: { check: FinishedCheck | undefined; t: Dict }) {
  const data = check?.data as { robotsFound: boolean; path?: string; verdicts: Verdict[] } | undefined;
  // When every bot shares the same off-page Disallow list, say it once instead of on every row.
  const lists = data?.verdicts.filter((v) => v.access !== 'blocked').map((v) => (v.restricted ?? []).join('\n')) ?? [];
  const shared = lists.length > 1 && lists.every((l) => l === lists[0]) && lists[0] ? data!.verdicts.find((v) => v.access !== 'blocked')!.restricted! : null;
  return (
    <section className="sec" aria-labelledby="cr-h">
      <div className="sec-head">
        <Kicker>{t.crawlers}</Kicker>
        <h2 id="cr-h" className="section-title">{t.crawlersTitleA} <span className="mute">{t.crawlersTitleB}</span></h2>
        <p className="hand sec-hand" aria-hidden="true"><HandArrow />{t.handRobots}</p>
      </div>
      {!data ? <p className="card empty-card">{t.noCrawlerData}</p> : (
        <div className="card tbl-card">
          <p className="tbl-path">{t.forPath} <code>{data.path ?? '/'}</code></p>
          {shared && (
            <p className="tbl-shared">
              {t.otherRulesAll}{' '}
              {shared.slice(0, 6).map((p) => <code key={p}>{p}</code>)}
              {shared.length > 6 && <span> +{shared.length - 6}</span>}
            </p>
          )}
          <table className="tbl">
            <caption className="sr-only">{t.crawlersSub}</caption>
            <thead><tr><th scope="col">{t.bot}</th><th scope="col">{t.role}</th><th scope="col">{t.access}</th></tr></thead>
            <tbody>
              {data.verdicts.map((v) => {
                const blocked = v.access === 'blocked';
                const others = v.restricted?.length ?? 0;
                return (
                  <tr key={v.bot}>
                    <th scope="row">
                      <span className="bot-name">{v.bot}</span>
                      <span className="bot-vendor">{AI_BOTS.find((b) => b.token === v.bot)?.vendor ?? ''}</span>
                    </th>
                    <td><span className={`role role-${v.kind}`}>{v.kind === 'training' ? t.training : v.kind === 'search' ? t.search : t.user}</span></td>
                    <td>
                      <span className={`chip ${blocked ? 'fail' : 'pass'}`}><Icon name={blocked ? 'x' : 'check'} size={14} />{blocked ? t.blocked : t.allowed}</span>
                      {blocked && v.rule && <span className="rule-note"><code>{v.rule}</code></span>}
                      {!blocked && others > 0 && !shared && (
                        <span className="rule-note" title={v.restricted!.join(', ')}>+{others} {t.otherRules}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data.robotsFound && <p className="tbl-foot">{t.noRobots}</p>}
        </div>
      )}
    </section>
  );
}
