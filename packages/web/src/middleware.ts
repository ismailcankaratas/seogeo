import { NextResponse, type NextRequest } from 'next/server';

/** Forwards a valid ?lang= to server components so the root layout can set <html lang> and the OG image can pick a language. */
export function middleware(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('lang');
  const headers = new Headers(req.headers);
  headers.delete('x-lang-q');
  if (q === 'en' || q === 'tr') headers.set('x-lang-q', q);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
