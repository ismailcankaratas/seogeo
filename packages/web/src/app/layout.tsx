import type { Metadata, Viewport } from 'next';
import { getDict } from '@/lib/i18n';
import { getLang } from '@/lib/lang';
import './globals.css';

/** Turkish by default; the cookie set by the language switch can make it English. Pages may override. */
export async function generateMetadata(): Promise<Metadata> {
  const t = getDict(await getLang(undefined));
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3210'),
    title: { default: t.metaTitle, template: '%s · seogeo' },
    description: t.metaDesc,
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
