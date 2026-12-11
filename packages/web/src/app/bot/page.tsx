import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BtnLink, Kicker } from '@/components/ui';
import { getDict } from '@/lib/i18n';
import { getLang } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';

type Props = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const t = getDict(await getLang((await searchParams).lang));
  return { title: t.botTitle, description: t.botDesc, alternates: { canonical: `${SITE_URL}/bot` } };
}

export default async function BotPage({ searchParams }: Props) {
  const lang = await getLang((await searchParams).lang);
  const t = getDict(lang);
  return (
    <Shell lang={lang} t={t} path="/bot">
      <section className="botpage">
        <div className="card botpage-card">
          <Kicker>{t.botKicker}</Kicker>
          <h1 className="section-title">{t.botH1}</h1>
          <p>{t.botLead}</p>
          <h2>{t.botWhatH}</h2>
          <ul>{t.botWhat.map((x) => <li key={x}>{x}</li>)}</ul>
          <h2>{t.botLimitsH}</h2>
          <ul>{t.botLimits.map((x) => <li key={x}>{x}</li>)}</ul>
          <h2>{t.botIdH}</h2>
          <p><code>seogeo/0.1.0 (+{SITE_URL}/bot)</code></p>
          <p>{t.botId}</p>
          <h2>{t.botOptH}</h2>
          <p>{t.botOpt}</p>
          <pre>{'User-agent: seogeo\nDisallow: /'}</pre>
          <p>{t.botOptNote}</p>
          <BtnLink href={`/?lang=${lang}`} label={t.botBack} />
        </div>
      </section>
    </Shell>
  );
}
