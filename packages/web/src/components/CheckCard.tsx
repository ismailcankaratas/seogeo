import type { FinishedCheck } from '@seogeo/core';
import type { Dict, Lang } from '@/lib/i18n';
import { trEvidence, trText, trTitle } from '@/lib/checks-tr';

export function CheckCard({ c, t, lang }: { c: FinishedCheck; t: Dict; lang: Lang }) {
  const trEv = (e: { label: string; value?: string }) => trEvidence(lang, e);
  const label = { pass: t.s_pass, warn: t.s_warn, fail: t.s_fail, info: t.s_info }[c.status];
  return (
    <article className={`check st-${c.status}`}>
      <span className={`chip ${c.status}`}>{label}</span>
      <h3>{trTitle(lang, c.id, c.title)}</h3>
      <p className="check-sum">{trText(lang, c.summary)}</p>
      {c.fix && c.status !== 'pass' && <p className="fixbox"><b>{t.fix}</b>{trText(lang, c.fix)}</p>}
      {c.evidence.length > 0 && (
        <details>
          <summary>{t.evidence} · {c.evidence.length} {t.items}</summary>
          <ul className="evlist">
            {c.evidence.map((e, i) => (
              <li key={i}><span className="l">{trEv(e).label}</span>{e.value ? <span className="v">{trEv(e).value}</span> : null}</li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
