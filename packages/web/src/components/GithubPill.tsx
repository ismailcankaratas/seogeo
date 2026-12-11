import { GITHUB } from '@/lib/site';
import type { Dict, Lang } from '@/lib/i18n';

const API = 'https://api.github.com/repos/ismailcankaratas/seogeo';

/** Star count from the GitHub API (cached 1h by Next, short timeout). null on any failure. */
async function stars(): Promise<number | null> {
  try {
    const res = await fetch(API, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'seogeo-web' },
    });
    if (!res.ok) return null;
    const n = ((await res.json()) as { stargazers_count?: unknown }).stargazers_count;
    return typeof n === 'number' && Number.isFinite(n) ? n : null;
  } catch { return null; }
}

export async function GithubPill({ lang, t }: { lang: Lang; t: Dict }) {
  const n = await stars();
  const count = n === null ? null : new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return (
    <a className="gh-pill" href={GITHUB} target="_blank" rel="noopener" aria-label={count ? `${t.ghLabel}, ${count} ${t.ghStars}` : t.ghLabel}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
      </svg>
      <span>GitHub</span>
      {count && <span className="gh-count" aria-hidden="true">★ {count}</span>}
    </a>
  );
}
