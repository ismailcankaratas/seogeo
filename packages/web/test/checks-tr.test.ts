import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CHECKS } from '../../core/src/checks/index.js';
import { TITLES_TR, trEvidence, trText, trTitle } from '../src/lib/checks-tr';

describe('Turkish check layer', () => {
  it('has a Turkish title for every core check', () => {
    const missing = ALL_CHECKS.map((c) => c.id).filter((id) => !TITLES_TR[id]);
    expect(missing).toEqual([]);
  });
  it('leaves English untouched and falls back to English for unknown strings', () => {
    expect(trText('en', 'No llms.txt')).toBe('No llms.txt');
    expect(trText('tr', 'Something core says that we never mapped')).toBe('Something core says that we never mapped');
    expect(trTitle('tr', 'not-a-check', 'Original')).toBe('Original');
  });
  it('translates GEO summaries and fixes, including compound and parameterised ones', () => {
    expect(trText('tr', 'All major AI search and training crawlers are allowed')).toBe('Tüm büyük yapay zekâ arama ve eğitim botlarına izin var');
    expect(trText('tr', '62% of content visible without JavaScript (estimate)')).toBe('İçeriğin %62’i JavaScript olmadan görünüyor (tahmin)');
    expect(trText('tr', 'Entity score 40/100 — AI engines cannot tell who is behind this site')).toMatch(/^Kimlik puanı 40\/100: /);
    expect(trText('tr', 'To be quoted by AI answers: add lists or tables; cite and link your sources.')).toBe('Yapay zekâ yanıtlarında alıntılanmak için: liste veya tablo ekleyin; kaynaklarınızı belirtip bağlantı verin.');
    expect(trText('tr', 'llms.txt present but no markdown links, does not start with an H1 title')).toBe('llms.txt var ama markdown bağlantı yok, H1 başlıkla başlamıyor');
    expect(trText('tr', '2 H1s; 1 empty heading(s)')).toBe('2 adet H1; 1 boş başlık');
  });
  it('translates every GEO string in stored reports (when present)', () => {
    const dir = path.join(__dirname, '..', '.data', 'reports');
    if (!existsSync(dir)) return;
    const misses: string[] = [];
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const r = JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as { results: { group: string; summary: string; fix?: string; id: string }[] };
      for (const c of r.results.filter((x) => x.group === 'geo' && x.id !== 'llm-quality' && x.id !== 'ai-visibility')) {
        for (const s of [c.summary, c.fix]) if (s && trText('tr', s) === s) misses.push(`${c.id}: ${s}`);
      }
    }
    expect(misses).toEqual([]);
  });

  it('translates evidence labels and common values, leaves URLs/numbers/raw text alone', () => {
    const t = (label: string, value?: string) => trEvidence('tr', { label, value });
    expect(t('words in raw HTML', '786')).toEqual({ label: 'ham HTML’deki kelime', value: '786' });
    expect(t('page URL', 'https://a.com/')).toEqual({ label: 'sayfa URL’si', value: 'https://a.com/' });
    expect(t('meta robots', 'index, follow')).toEqual({ label: 'meta robots', value: 'index, follow' });
    expect(t('title', 'Merhaba dünya')).toEqual({ label: 'başlık', value: 'Merhaba dünya' });
    expect(t('length', '42 characters')).toEqual({ label: 'uzunluk', value: '42 karakter' });
    expect(t('host match', 'yes').value).toBe('evet');
    expect(t('/llms.txt', 'not found (HTTP 404)').value).toBe('bulunamadı (HTTP 404)');
    expect(t('/llms-full.txt', 'found (120 bytes)').value).toBe('bulundu (120 bayt)');
    expect(t('X-Frame-Options', '✗ missing').value).toBe('✗ eksik');
    expect(t('logo in schema', '✓ present').value).toBe('✓ var');
    expect(t('sameAs profile links', '✗ none (link your social/Wikipedia/Wikidata profiles)').value).toMatch(/^✗ yok/);
    expect(t('https://x.com/a.png', 'missing alt')).toEqual({ label: 'https://x.com/a.png', value: 'alt metni yok' });
    expect(t('GPTBot [training]', 'ALLOWED for / (no rule → default allow) — OpenAI: Collects content to train OpenAI models').label).toBe('GPTBot [eğitim]');
    expect(t('GPTBot [training]', 'BLOCKED for / (Disallow: /) — OpenAI: Collects content to train OpenAI models').value).toBe('ENGELLİ · yol: / (Disallow: /) — OpenAI: OpenAI modellerini eğitmek için içerik toplar');
    expect(t('this page for Googlebot', 'allowed')).toEqual({ label: 'bu sayfa, Googlebot için', value: 'izinli' });
    expect(t('Q2 ✗ not mentioned', 'Hangi araç?').label).toBe('S2 ✗ anılmadı');
    expect(t('registered', '2020-01-01 (6.9 years)').value).toBe('2020-01-01 (6.9 yıl)');
    expect(t('valid until', '2027-01-01 (30 days left)').value).toBe('2027-01-01 (30 gün kaldı)');
  });
  it('keeps evidence in English for English reports and unknown strings', () => {
    expect(trEvidence('en', { label: 'page URL', value: 'missing' })).toEqual({ label: 'page URL', value: 'missing' });
    expect(trEvidence('tr', { label: 'mystery label', value: 'mystery value' })).toEqual({ label: 'mystery label', value: 'mystery value' });
    expect(trEvidence('tr', { label: 'noindex' })).toEqual({ label: 'noindex', value: undefined });
  });
  it('translates remaining SEO/tech summaries and fixes', () => {
    expect(trText('tr', 'http:// does not redirect to https://; www.example.com and example.com both serve content (duplicate hosts)')).toBe('http:// adresi https:// adresine yönlenmiyor; www.example.com ve example.com ikisi de içerik sunuyor (yinelenen alan adı)');
    expect(trText('tr', '1 A, 0 AAAA, 4 NS — no IPv6, MX ✓, no CAA, no SPF')).toBe('1 A, 0 AAAA, 4 NS: IPv6 yok, MX var, CAA yok, SPF yok');
    expect(trText('tr', 'hreflang issues: missing x-default')).toBe('hreflang sorunları: x-default eksik');
    expect(trText('tr', 'No valid robots.txt (HTTP 404)')).toBe('Geçerli robots.txt yok (HTTP 404)');
    expect(trText('tr', 'HTML over 500 KB; text is only 2.2% of the HTML')).toBe('HTML 500 KB’ın üstünde; metin HTML’in yalnızca %2.2’i');
  });
  it('translates every SEO/tech/perf string in stored reports (when present)', () => {
    const dir = path.join(__dirname, '..', '.data', 'reports');
    if (!existsSync(dir)) return;
    const misses: string[] = [];
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const r = JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as { results: { group: string; summary: string; fix?: string; id: string }[] };
      for (const c of r.results.filter((x) => x.group !== 'geo')) {
        for (const x of [c.summary, c.fix]) if (x && trText('tr', x) === x && !/^(lang="|TTFB )/.test(x)) misses.push(`${c.id}: ${x}`);
      }
    }
    expect(misses).toEqual([]);
  });
});
