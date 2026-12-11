'use client';
import type { Lang } from '@/lib/i18n';

export function LangSwitch({ lang, path, label }: { lang: Lang; path: string; label: string }) {
  const set = (l: Lang) => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; };
  return (
    <nav className="lang" aria-label={label}>
      {(['tr', 'en'] as const).map((l) => (
        <a key={l} href={`${path}?lang=${l}`} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => set(l)}>{l.toUpperCase()}</a>
      ))}
    </nav>
  );
}
