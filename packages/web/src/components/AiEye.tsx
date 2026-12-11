import type { Report } from '@seogeo/core';
import type { Dict, Lang } from '@/lib/i18n';
import { pctText } from '@/lib/view';
import { HandArrow, Icon, Kicker } from './ui';

/** Deterministic ghost-line widths: look hand-made, never flicker between renders. */
function ghostWidths(n: number): number[] {
  let s = 11;
  return Array.from({ length: n }, () => { s = (s * 9301 + 49297) % 233280; return 46 + Math.round((s / 233280) * 50); });
}

/**
 * The report's hero, set on a navy band: a white "human" card next to a translucent "bot" card.
 * The visible share is a lime highlighter stroke; hidden content shows up as ghost lines in the bot pane.
 */
export function AiEye({ view, t, lang }: { view: NonNullable<Report['aiView']>; t: Dict; lang: Lang }) {
  const pct = view.visiblePct;
  const hidden = 100 - pct;
  const ghosts = Math.max(0, Math.min(8, Math.round(hidden / 12)));
  const exact = view.method === 'playwright' && view.renderedSnippet !== null;
  return (
    <section className="eye" aria-labelledby="eye-h">
      <div className="eye-head">
        <div>
          <Kicker>{t.aiEyeTitle}</Kicker>
          <h2 id="eye-h" className="section-title">{t.aiEyeTitleA} <span className="mute">{t.aiEyeTitleB}</span></h2>
          <p className="eye-sub">{t.aiEyeSub}</p>
        </div>
        <div className="eye-score">
          <p className="eye-num"><span className="pct-hl">{pctText(lang, pct)}</span></p>
          <p className="eye-cap">
            {t.visibleNoJs}
            <span className={`pill-method${exact ? '' : ' is-est'}`}>{exact ? t.methodExact : t.methodEstimate}</span>
          </p>
          <p className="eye-explain">
            <span>{exact ? t.eyeExplain : t.eyeExplainEst}</span>
            <span className="hint" tabIndex={0} role="img" aria-label={t.eyeExplainTip} title={t.eyeExplainTip}>?</span>
          </p>
        </div>
      </div>

      <div className="meter" role="img" aria-label={`${pctText(lang, pct)} ${t.visibleNoJs}`}>
        <i style={{ width: `${Math.max(pct, 2)}%` }} />
      </div>
      <div className="meter-legend" aria-hidden="true">
        <span><Icon name="check" size={14} />{pctText(lang, pct)}</span>
        <span><Icon name="x" size={14} />{pctText(lang, hidden)}</span>
      </div>

      <div className="panes">
        <article className="pane pane-human">
          <header className="pane-head">
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            <div>
              <h3>{t.human}</h3>
              <p className="pane-sub">{t.humanSub}</p>
            </div>
          </header>
          {view.renderedSnippet !== null ? (
            <>
              <p className="pane-txt">{view.renderedSnippet || '…'}</p>
              {view.renderedWords !== null && <p className="pane-meta">{view.renderedWords} {t.wordsRendered}</p>}
            </>
          ) : (
            <div className="fallback">
              <span className="fallback-arch" aria-hidden="true"><Icon name="window" size={26} /></span>
              <p className="fallback-title">{t.fallbackTitle}</p>
              <p className="fallback-text">{t.fallbackText}</p>
              <p className="fallback-hint">{t.fallbackHint} <code>{t.fallbackCmd}</code></p>
            </div>
          )}
        </article>

        <article className="pane pane-bot">
          <header className="pane-head">
            <span className="bot-badge" aria-hidden="true"><Icon name="bot" size={18} /></span>
            <div>
              <h3>{t.bots}</h3>
              <p className="pane-sub">{t.botsSub}</p>
            </div>
          </header>
          <p className="pane-txt">{view.rawSnippet ? view.rawSnippet : <span className="empty">{t.nothing}</span>}</p>
          {ghosts > 0 ? (
            <div className="ghosts">
              <div className="ghost-lines" aria-hidden="true">{ghostWidths(ghosts).map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>
              <p className="hand ghost-hand"><HandArrow />{t.handMissing}</p>
            </div>
          ) : (
            <p className="hand ghost-hand is-ok">{t.handAllVisible}</p>
          )}
          <p className="pane-meta">{view.rawWords} {t.wordsRaw}</p>
        </article>
      </div>
      {exact && view.renderedWords !== null && <p className="eye-note">{t.eyeCounts}</p>}
    </section>
  );
}
