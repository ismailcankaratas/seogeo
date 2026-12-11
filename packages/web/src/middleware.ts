import { NextResponse, type NextRequest } from 'next/server';

const CANONICAL = 'https://seogeo.ismailcankaratas.com.tr';

/** Forwards a valid ?lang= to server components so the root layout can set <html lang> and the OG image can pick a language. */
export function middleware(req: NextRequest) {
  // The Railway host duplicates the site: send it to the custom domain for good (health check stays reachable).
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').split(',')[0].trim().toLowerCase();
  if (host.endsWith('.up.railway.app') && req.nextUrl.pathname !== '/api/health') {
    return NextResponse.redirect(CANONICAL + req.nextUrl.pathname + req.nextUrl.search, 301);
  }
  const q = req.nextUrl.searchParams.get('lang');
  const headers = new Headers(req.headers);
  headers.delete('x-lang-q');
  if (q === 'en' || q === 'tr') headers.set('x-lang-q', q);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
