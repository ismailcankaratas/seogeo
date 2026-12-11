import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: 'monthly',
      priority: 1,
      alternates: { languages: { tr: `${SITE_URL}/`, en: `${SITE_URL}/?lang=en`, 'x-default': `${SITE_URL}/` } },
    },
    { url: `${SITE_URL}/?lang=en`, changeFrequency: 'monthly', priority: 0.8, alternates: { languages: { tr: `${SITE_URL}/`, en: `${SITE_URL}/?lang=en`, 'x-default': `${SITE_URL}/` } } },
    { url: `${SITE_URL}/bot`, changeFrequency: 'yearly', priority: 0.3, alternates: { languages: { tr: `${SITE_URL}/bot`, en: `${SITE_URL}/bot?lang=en`, 'x-default': `${SITE_URL}/bot` } } },
    { url: `${SITE_URL}/bot?lang=en`, changeFrequency: 'yearly', priority: 0.2, alternates: { languages: { tr: `${SITE_URL}/bot`, en: `${SITE_URL}/bot?lang=en`, 'x-default': `${SITE_URL}/bot` } } },
  ];
}
