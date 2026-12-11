import { AuditForm } from '@/components/AuditForm';
import { Shell } from '@/components/Shell';
import { Hl, Icon, Kicker } from '@/components/ui';
import { trTitle } from '@/lib/checks-tr';
import { getDict } from '@/lib/i18n';
import { getLang } from '@/lib/lang';
import { pctText } from '@/lib/view';

/**
 * Home: the form on the left, and on the right the tool's own idea in one picture: the same page as
 * two overlapping sheets, a white browser sheet and a navy GPTBot sheet, joined by the "visible without JS" badge.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const t = getDict(await getLang((await searchParams).lang));
  return { title: { absolute: t.metaTitle }, description: t.metaDesc };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const lang = await getLang((await searchParams).lang);
  const t = getDict(lang);
  return (
    <Shell lang={lang} t={t} path="/">
      <section className="home" aria-labelledby="hero-h">
        <div className="home-grid">
          <div className="home-copy">
            <Kicker>{t.heroKicker}</Kicker>
            <h1 id="hero-h">
              {t.heroA}{' '}
              <span className="mute">{t.heroB1 && <>{t.heroB1} </>}<span className="ink"><Hl>{t.heroHl}</Hl></span> {t.heroB2}</span>
            </h1>
            <p className="pitch">{t.pitch}</p>
            <AuditForm t={t} lang={lang} />
          </div>

          <div className="duo" aria-hidden="true">
            <div className="sheet sheet-human">
              <div className="sheet-head">
                <span className="dots"><i /><i /><i /></span>
                <span className="sheet-url">acme.studio</span>
                <span className="sheet-meta">{t.specHuman}</span>
              </div>
              <div className="sheet-body">
                <p className="sheet-h">Acme Studio</p>
                <p className="sheet-p">Handmade oak furniture since 1998.</p>
                <div className="sheet-img blue-grad"><Icon name="window" size={22} /></div>
                <i className="ln" style={{ width: '92%' }} />
                <i className="ln" style={{ width: '78%' }} />
                <i className="ln" style={{ width: '85%' }} />
                <span className="sheet-cta">Shop the collection</span>
              </div>
            </div>
            <div className="sheet sheet-bot">
              <div className="sheet-head">
                <span className="bot-badge"><Icon name="bot" size={16} /></span>
                <span className="sheet-url">{t.specTitle}</span>
                <span className="sheet-meta">{t.specFile}</span>
              </div>
              <div className="sheet-body">
                <p className="sheet-p is-raw">Acme Studio. Handmade oak furniture since 1998.</p>
                <i className="ln ghost" style={{ width: '58%', height: 46 }} />
                <i className="ln ghost" style={{ width: '92%' }} />
                <i className="ln ghost" style={{ width: '78%' }} />
                <i className="ln ghost" style={{ width: '85%' }} />
                <p className="hand sheet-hand">{t.specHand}</p>
              </div>
            </div>
            <div className="seam">
              <span className="seam-cap">{t.specPct}<span className="pill-phos">{t.specSample}</span></span>
              <span className="seam-num"><span className="pct-hl">{pctText(lang, 23)}</span></span>
            </div>
          </div>
        </div>
      </section>

      <section className="preview" aria-labelledby="pv-h">
        <h2 id="pv-h" className="preview-title">{t.previewTitle}</h2>
        <div className="preview-card card">
          <article className="pv">
            <span className="pv-ico"><Icon name="eye" size={18} /></span>
            <h3>{t.f1t}</h3>
            <p>{t.f1d}</p>
            <div className="pv-meter" aria-hidden="true"><i style={{ width: '23%' }} /></div>
          </article>
          <article className="pv">
            <span className="pv-ico"><Icon name="bot" size={18} /></span>
            <h3>{t.f2t}</h3>
            <p>{t.f2d}</p>
            <ul className="pv-rows" aria-hidden="true">
              <li><span>GPTBot</span><span className="chip pass"><Icon name="check" size={12} />{t.allowed}</span></li>
              <li><span>CCBot</span><span className="chip fail"><Icon name="x" size={12} />{t.blocked}</span></li>
            </ul>
          </article>
          <article className="pv">
            <span className="pv-ico"><Icon name="doc" size={18} /></span>
            <h3>{t.f3t}</h3>
            <p>{t.f3d}</p>
            <ul className="pv-rows" aria-hidden="true">
              <li><span>{trTitle(lang, 'meta-description', 'Meta description')}</span><span className="chip fail">{t.s_fail}</span></li>
              <li><span>{trTitle(lang, 'llms-txt', 'llms.txt')}</span><span className="chip warn">{t.s_warn}</span></li>
            </ul>
          </article>
        </div>
      </section>
    </Shell>
  );
}
