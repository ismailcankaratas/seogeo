import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getLang } from '@/lib/lang';
import { loadReport } from '@/lib/store';
import { hostOf, splitHost } from '@/lib/view';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'seogeo report';

const INK = '#0F1117', MIST = '#C3CDFF', MUTE = 'rgba(255,255,255,0.52)', BLUE = '#3F5BFF', NIGHT = '#121858', DEEP = '#0A0D33', PHOS = '#D4FF3A';
const FONTS = path.join(process.cwd(), 'src', 'fonts');
const MARK = path.join(process.cwd(), 'public', 'brand', 'seogeo-icon.svg');

/** Official seogeo mark as a data URI (Satori renders SVG <img>). */
async function markUri(): Promise<string | null> {
  const svg = await readFile(MARK).catch(() => null);
  return svg ? `data:image/svg+xml;base64,${svg.toString('base64')}` : null;
}

async function fonts() {
  const [geist, caveatA, caveatB] = await Promise.all([
    readFile(path.join(FONTS, 'Geist-Regular.ttf')),
    readFile(path.join(FONTS, 'caveat-latin-600-normal.woff')),
    readFile(path.join(FONTS, 'caveat-latin-ext-600-normal.woff')),
  ]).catch(() => [null, null, null] as const);
  if (!geist || !caveatA || !caveatB) return undefined;
  return [
    { name: 'Geist', data: geist, weight: 400 as const, style: 'normal' as const },
    { name: 'Caveat', data: caveatA, weight: 600 as const, style: 'normal' as const },
    { name: 'Caveat', data: caveatB, weight: 600 as const, style: 'normal' as const },
  ];
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r, mark] = await Promise.all([loadReport(id), markUri()]);
  const en = (await getLang(undefined)) === 'en';
  const L = en
    ? { badge: 'SEO + GEO audit', seo: 'SEO score', geo: 'Technical readiness', read: 'What AI bots can read', vis: 'visible without JavaScript', hand: 'through GPTBot’s eyes', na: 'n/a', pct: (n: number) => `${n}%` }
    : { badge: 'SEO + GEO denetimi', seo: 'SEO puanı', geo: 'Teknik hazırlık', read: 'Yapay zekâ botlarının okuyabildiği', vis: 'JavaScript olmadan görünür', hand: 'GPTBot’un gözünden', na: 'yok', pct: (n: number) => `%${n}` };
  const [hostA, hostB] = splitHost(r ? hostOf(r.url) : 'seogeo');
  const pct = r?.aiView?.visiblePct ?? null;
  const seo = r?.scores.seo ?? null, geo = r?.scores.geo ?? null;

  const Score = ({ label, n, blue }: { label: string; n: number | null; blue?: boolean }) => (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '22px 26px', borderRadius: 24, background: blue ? `linear-gradient(150deg, #2f49f2 0%, ${BLUE} 45%, #6e86ff 100%)` : 'rgba(255,255,255,0.07)', border: blue ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.14)', color: '#fff' }}>
      <div style={{ display: 'flex', fontSize: 24, color: blue ? 'rgba(255,255,255,0.9)' : MIST }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 4 }}>
        <span style={{ fontSize: 120, lineHeight: 1, letterSpacing: -7 }}>{n ?? L.na}</span>
        <span style={{ fontSize: 28, marginLeft: 8, opacity: 0.6 }}>/ 100</span>
      </div>
      <div style={{ display: 'flex', height: 10, marginTop: 14, borderRadius: 999, background: blue ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'flex', width: `${n ?? 0}%`, borderRadius: 999, background: blue ? PHOS : '#6E86FF' }} />
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', padding: 22, background: DEEP, fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', flex: 1, gap: 22, padding: 36, borderRadius: 32, background: `radial-gradient(50% 70% at 30% 0%, rgba(63,91,255,0.4), rgba(63,91,255,0) 70%), linear-gradient(180deg, #151c66 0%, ${NIGHT} 100%)`, border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1.15 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {mark ? <img src={mark} width={44} height={44} alt="" /> : <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 12, background: BLUE }} />}
              <div style={{ display: 'flex', fontSize: 30, letterSpacing: -1.5 }}>seo<span style={{ color: MUTE }}>geo</span></div>
              <div style={{ display: 'flex', marginLeft: 8, padding: '6px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', fontSize: 18, color: MIST }}>{L.badge}</div>
            </div>
            <div style={{ display: 'flex', marginTop: 34, fontSize: hostA.length + hostB.length > 16 ? 64 : 86, letterSpacing: -4, lineHeight: 1 }}>
              {hostA}<span style={{ color: MUTE }}>{hostB}</span>
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 'auto' }}>
              <Score label={L.seo} n={seo} />
              <Score label={L.geo} n={geo} blue />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 0.85, padding: '30px 30px 28px', borderRadius: 26, background: '#fff', color: INK, position: 'relative', overflow: 'hidden', boxShadow: '0 30px 70px -30px rgba(0,0,0,0.7)' }}>
            <div style={{ display: 'flex', position: 'absolute', left: -60, top: 160, width: 520, height: 420, borderRadius: 999, background: 'radial-gradient(circle at center, rgba(63,91,255,0.16) 0%, rgba(63,91,255,0) 70%)' }} />
            <div style={{ display: 'flex', fontSize: 24, color: '#5B6070' }}>{L.read}</div>
            <div style={{ display: 'flex', marginTop: 26 }}>
              <div style={{ display: 'flex', padding: '0 18px', borderRadius: 18, background: PHOS, color: INK, fontSize: 150, lineHeight: 1.05, letterSpacing: -9 }}>
                {pct === null ? L.na : L.pct(pct)}
              </div>
            </div>
            <div style={{ display: 'flex', marginTop: 16, fontSize: 26 }}>{L.vis}</div>
            <div style={{ display: 'flex', height: 16, marginTop: 18, borderRadius: 999, background: '#E3E8FF' }}>
              <div style={{ display: 'flex', width: `${pct ?? 0}%`, borderRadius: 999, background: `linear-gradient(90deg, #2f49f2, ${BLUE})` }} />
            </div>
            <div style={{ display: 'flex', marginTop: 'auto', fontFamily: 'Caveat', fontSize: 40, color: BLUE }}>{L.hand}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await fonts() },
  );
}
