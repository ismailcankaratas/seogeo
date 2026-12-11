import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** iOS home-screen icon: the official mark (unchanged artwork) on the site's night background (iOS needs an opaque icon). */
export default async function AppleIcon() {
  const svg = await readFile(path.join(process.cwd(), 'public', 'brand', 'seogeo-icon.svg'));
  const src = `data:image/svg+xml;base64,${svg.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#121858' }}>
        <img src={src} width={128} height={128} alt="" />
      </div>
    ),
    size,
  );
}
