import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getLang } from '@/lib/lang';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'seogeo: SEO + GEO audit';

const MIST = '#C3CDFF', MUTE = 'rgba(255,255,255,0.52)', BLUE = '#3F5BFF', NIGHT = '#121858', DEEP = '#0A0D33', PHOS = '#D4FF3A', INK = '#0F1117';

/** Home share card: brand mark, headline, the "visible without JS" idea. Geist only. */
export default async function Image() {
  const [svg, geist] = await Promise.all([
    readFile(path.join(process.cwd(), 'public', 'brand', 'seogeo-icon.svg')).catch(() => null),
    readFile(path.join(process.cwd(), 'src', 'fonts', 'Geist-Regular.ttf')).catch(() => null),
  ]);
  const mark = svg ? `data:image/svg+xml;base64,${svg.toString('base64')}` : null;
  const en = (await getLang(undefined)) === 'en';
  const L = en
    ? { badge: 'SEO + GEO audit', a: 'See your site the way', b: 'AI crawlers', c: 'see it.', sub: 'Free and open source. GPTBot, ClaudeBot, PerplexityBot: what can they read?' }
    : { badge: 'SEO + GEO analizi', a: 'Sitenizi', b: 'yapay zekâ botlarının', c: 'gözünden görün.', sub: 'Ücretsiz ve açık kaynak. GPTBot, ClaudeBot, PerplexityBot neyi okuyabiliyor?' };
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', padding: 22, background: DEEP, fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '44px 56px', borderRadius: 32, background: `radial-gradient(60% 80% at 25% 0%, rgba(63,91,255,0.45), rgba(63,91,255,0) 70%), linear-gradient(180deg, #151c66 0%, ${NIGHT} 100%)`, border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {mark ? <img src={mark} width={56} height={56} alt="" /> : <div style={{ display: 'flex', width: 56, height: 56, borderRadius: 14, background: BLUE }} />}
            <div style={{ display: 'flex', fontSize: 38, letterSpacing: -2 }}>seo<span style={{ color: MUTE }}>geo</span></div>
            <div style={{ display: 'flex', marginLeft: 10, padding: '8px 18px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', fontSize: 22, color: MIST }}>{L.badge}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 70, fontSize: 92, letterSpacing: -5, lineHeight: 1.04 }}>
            <div style={{ display: 'flex' }}>{L.a}</div>
            <div style={{ display: 'flex' }}>
              <span style={{ display: 'flex', padding: '0 18px', marginLeft: -6, borderRadius: 18, background: PHOS, color: INK }}>{L.b}</span>
              <span style={{ marginLeft: 20, color: MUTE }}>{L.c}</span>
            </div>
          </div>
          <div style={{ display: 'flex', marginTop: 'auto', fontSize: 28, color: MIST }}>{L.sub}</div>
        </div>
      </div>
    ),
    { ...size, fonts: geist ? [{ name: 'Geist', data: geist, weight: 400 as const, style: 'normal' as const }] : undefined },
  );
}
