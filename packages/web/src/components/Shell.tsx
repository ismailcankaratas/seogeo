import Link from 'next/link';
import type { Dict, Lang } from '@/lib/i18n';
import { LangSwitch } from './LangSwitch';

/** Frame → rounded night canvas → top bar, content, footer. */
export function Shell({ lang, t, path, children }: { lang: Lang; t: Dict; path: string; children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <div className="frame">
        <div className="canvas">
          <header className="topbar">
            <Link className="brand" href={`/?lang=${lang}`}>
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                  <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <span className="brand-word">seo<span className="mute">geo</span></span>
            </Link>
            <span className="topbar-tag">{t.tagline}</span>
            <LangSwitch lang={lang} path={path} label={t.language} />
          </header>
          <main id="main" tabIndex={-1} lang={lang}>{children}</main>
          <footer className="foot">
            <span>{t.footNote}</span>
            <span>seogeo · MIT</span>
          </footer>
        </div>
      </div>
    </>
  );
}
