import Link from 'next/link';
import type { Dict, Lang } from '@/lib/i18n';
import { LangSwitch } from './LangSwitch';
import { Arrow } from './ui';

/** Frame → rounded night canvas → top bar, content, footer. */
export function Shell({ lang, t, path, children }: { lang: Lang; t: Dict; path: string; children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <div className="frame">
        <div className="canvas">
          <header className="topbar">
            <Link className="brand" href={`/?lang=${lang}`}>
              {/* Official wordmark (white, for the dark canvas). 316×72 artwork shown at 36px tall, the old mark height. */}
              <img className="brand-logo" src="/brand/seogeo-logo-dark.svg" alt="seogeo" width={158} height={36} />
            </Link>
            <span className="topbar-tag">{t.tagline}</span>
            <LangSwitch lang={lang} path={path} label={t.language} />
            <a className="btn btn-light" href="https://ismailcankaratas.com.tr/iletisim" target="_blank" rel="noopener" aria-label={t.contact}>
              <span className="btn-label">{t.contact}</span>
              <Arrow />
            </a>
          </header>
          <main id="main" tabIndex={-1} lang={lang}>{children}</main>
          <footer className="foot">
            <span>{t.footNote}</span>
            <span>
              seogeo · MIT · {t.footBy}{' '}
              <a href="https://ismailcankaratas.com.tr" rel="noopener" target="_blank">İsmail Can Karataş</a> ·{' '}
              <a href="https://github.com/ismailcankaratas/seogeo" rel="noopener" target="_blank">GitHub</a> ·{' '}
              <Link href={`/bot?lang=${lang}`}>{t.botTitle}</Link>
            </span>
          </footer>
        </div>
      </div>
    </>
  );
}
