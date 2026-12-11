import type { Group } from '@seogeo/core';
import type { Metadata } from 'next';
import { AiEye } from '@/components/AiEye';
import { CheckCard } from '@/components/CheckCard';
import { CopyButton } from '@/components/CopyButton';
import { Crawlers } from '@/components/Crawlers';
import { Shell } from '@/components/Shell';
import { BtnLink, Kicker } from '@/components/ui';
import { trText, trTitle } from '@/lib/checks-tr';
import { getDict } from '@/lib/i18n';
import { getLang } from '@/lib/lang';
import { loadReport } from '@/lib/store';
import { hostOf, splitHost, tone } from '@/lib/view';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = await loadReport(id);
  const lang = await getLang((await searchParams).lang);
  const t = getDict(lang);
  if (!r) return { title: t.notFoundTitle, robots: { index: false, follow: true } };
  const host = hostOf(r.url);
  const title = `${host}: SEO ${r.scores.seo ?? 'n/a'} · GEO ${r.scores.geo ?? 'n/a'}`;
  const description = r.summaryLine;
  const image = `/r/${id}/opengraph-image${lang === 'en' ? '?lang=en' : ''}`;
  return {
    title, description,
    openGraph: { title, description, type: 'website', url: `/r/${id}`, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    robots: { index: false, follow: true },
  };
}

const GROUPS: Group[] = ['geo', 'seo', 'tech', 'perf'];

export default async function ReportPage({ params, searchParams }: Props) {
  const { id } = await params;
  const lang = await getLang((await searchParams).lang);
  const t = getDict(lang);
  const r = await loadReport(id);

  if (!r) {
    return (
      <Shell lang={lang} t={t} path={`/r/${id}`}>
        <section className="notfound">
          <div className="card notfound-card">
            <Kicker>404</Kicker>
            <h1 className="section-title">{t.notFoundTitle}</h1>
            <p>{t.notFoundText}</p>
            <BtnLink href={`/?lang=${lang}`} label={t.newAudit} />
          </div>
        </section>
      </Shell>
    );
  }
  const g = (k: Group) => r.results.filter((x) => x.group === k);
  const gt = { geo: t.g_geo, seo: t.g_seo, tech: t.g_tech, perf: t.g_perf };
  const toneLabel = (n: number | null) => (n === null ? t.na : n >= 80 ? t.toneGood : n >= 50 ? t.toneWarn : t.toneBad);
  const [hostA, hostB] = splitHost(hostOf(r.url));
  const date = new Date(r.generatedAt).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const leadFix = r.topFixes.find((f) => f.status === 'fail') ?? r.results.find((x) => x.status === 'fail' && x.fix) ?? r.topFixes[0];
  const lead = leadFix ? { id: leadFix.id, title: leadFix.title } : null;
  const leadSum = leadFix ? trText(lang, r.results.find((x) => x.id === leadFix.id)?.summary)?.replace(/[.\s]+$/, '') : undefined;
  const vis = r.results.find((x) => x.id === 'ai-visibility');
  const visRan = !!vis && (vis.status === 'pass' || vis.status === 'warn');

  return (
    <Shell lang={lang} t={t} path={`/r/${id}`}>
      <header className="rhead">
        <div className="rhead-top">
          <div className="rhead-title">
            <Kicker>{t.reportKicker}</Kicker>
            <h1>{hostA}<span className="mute">{hostB}</span></h1>
            <ul className="meta-tags" aria-label={r.url}>
              <li className="tag tag-sm">{r.device === 'mobile' ? t.mobile : t.desktop}</li>
              <li className="tag tag-sm">{t.http} {r.httpStatus}</li>
              <li className="tag tag-sm">{t.generated} {date}</li>
            </ul>
          </div>
          <div className="rhead-actions">
            <CopyButton text={`/r/${id}`} label={t.copyLink} done={t.copied} arrow />
            <BtnLink href={`/?lang=${lang}`} label={t.newAudit} variant="light" />
          </div>
        </div>

        <div className="score-grid">
          {([['seo', t.seoScore, 'card'], ['geo', t.geoScore, 'blue-grad']] as const).map(([k, label, skin]) => {
            const n = r.scores[k];
            return (
              <div className={`score ${skin}`} key={k}>
                <p className="score-top"><span>{label}</span><span className={`chip ${tone(n)}`}>{toneLabel(n)}</span></p>
                <p className="score-num">{n ?? t.na}{n !== null && <small> / 100</small>}</p>
                <div className="score-track" role="img" aria-label={`${label}: ${n ?? t.na} ${n !== null ? t.scoreOf : ''}`}><i style={{ width: `${n ?? 0}%` }} /></div>
                {k === 'geo' && (
                  <p className="score-note">
                    {visRan ? <>{t.geoNoteRan} <b>{trText(lang, vis!.summary)}</b></> : t.geoNoteSkipped}
                  </p>
                )}
              </div>
            );
          })}
          <div className="score card counts">
            <p className="count"><span className="chip fail">{t.s_fail}</span><b>{r.totals.errors}</b><span>{t.errors}</span></p>
            <p className="count"><span className="chip warn">{t.s_warn}</span><b>{r.totals.opportunities}</b><span>{t.opportunities}</span></p>
            <p className="count"><span className="chip pass">{t.s_pass}</span><b>{r.totals.strong}</b><span>{t.strong}</span></p>
          </div>
        </div>

        <div className="sumline">
          <span className="sumline-label">{t.summary}</span>
          <code>{r.summaryLine}</code>
          <CopyButton text={r.summaryLine} label={t.copy} done={t.copied} />
        </div>
      </header>

      <section className="sec fixes-sec" aria-labelledby="fx-h">
        <span className="glow" style={{ width: 720, height: 520, left: '50%', top: 40, translate: '-50% 0' }} aria-hidden="true" />
        <div className="sec-head center">
          <Kicker>{t.fixesKicker}</Kicker>
          <h2 id="fx-h" className="section-title">{t.topFixes} <span className="mute">{t.topFixesSub}</span></h2>
        </div>
        {lead && <p className="fix-lead"><b>{t.fixLead}</b> {trTitle(lang, lead.id, lead.title)}{leadSum ? `: ${leadSum}` : ''}</p>}
        {r.topFixes.length ? (
          <ol className="fixes">
            {r.topFixes.map((f, i) => (
              <li key={f.id} className="fix">
                <span className="fix-no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="fix-grp">{f.group.toUpperCase()}</p>
                  <h3>{trTitle(lang, f.id, f.title)}</h3>
                  <p>{trText(lang, f.fix)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="fix-none">{t.noFixes}</p>}
      </section>

      {r.aiView && (
        <div className="stage">
          <span className="glow" style={{ width: 760, height: 560, left: '50%', top: 120, translate: '-50% 0' }} aria-hidden="true" />
          <AiEye view={r.aiView} t={t} lang={lang} />
        </div>
      )}

      <Crawlers check={r.results.find((x) => x.id === 'ai-crawlers')} t={t} />

      <section className="sec" aria-labelledby="all-h">
        <div className="sec-head">
          <Kicker>{t.tagline}</Kicker>
          <h2 id="all-h" className="section-title">{t.groupsTitleA} <span className="mute">{t.groupsTitleB}</span></h2>
        </div>
        {GROUPS.filter((k) => g(k).length).map((k) => (
          <div className="group" key={k} role="group" aria-labelledby={`g-${k}`}>
            <h3 id={`g-${k}`} className="group-title">{gt[k]}<span className="group-count">{g(k).length}</span></h3>
            <div className="checks">{g(k).map((c) => <CheckCard key={c.id} c={c} t={t} lang={lang} />)}</div>
          </div>
        ))}
      </section>

      <div className="fixes-cta"><BtnLink href={`/?lang=${lang}`} label={t.newAudit} /></div>
    </Shell>
  );
}
