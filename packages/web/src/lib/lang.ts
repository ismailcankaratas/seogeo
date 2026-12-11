import { cookies, headers } from 'next/headers';
import { resolveLang, type Lang } from './i18n';

export async function getLang(q: unknown): Promise<Lang> {
  const c = (await cookies()).get('lang')?.value;
  const h = await headers();
  const a = h.get('accept-language');
  return resolveLang((Array.isArray(q) ? q[0] : q) ?? h.get('x-lang-q'), c, a);
}
