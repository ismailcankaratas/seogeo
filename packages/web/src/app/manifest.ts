import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'seogeo',
    short_name: 'seogeo',
    description: 'Free open-source SEO + GEO audit: see your site the way AI crawlers see it.',
    start_url: '/',
    display: 'standalone',
    background_color: '#121858',
    theme_color: '#121858',
    lang: 'tr',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}
