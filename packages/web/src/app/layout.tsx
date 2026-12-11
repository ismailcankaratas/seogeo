import type { Metadata, Viewport } from 'next';
import { getDict } from '@/lib/i18n';
import { getLang } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import './globals.css';

/** Turkish by default; the cookie set by the language switch can make it English. Pages may override. */
export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLang(undefined));
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.seoTitle, template: '%s · seogeo' },
    description: t.seoDesc,
    applicationName: 'seogeo',
    authors: [{ name: 'İsmail Can Karataş', url: 'https://ismailcankaratas.com.tr' }],
    creator: 'İsmail Can Karataş',
  };
}
export const viewport: Viewport = { themeColor: '#121858', colorScheme: 'dark' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang(undefined);
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
