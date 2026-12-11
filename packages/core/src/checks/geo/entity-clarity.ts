import type { Check } from '../../types.js';
import { parseJsonLd, typesOf } from '../../parsers/jsonld.js';
import { fail, ok, warn } from '../helpers.js';

const ORG = /^(Organization|Corporation|LocalBusiness|NewsMediaOrganization|OnlineStore|Store|Restaurant|Person|EducationalOrganization|NGO|ProfessionalService|[A-Za-z]*Business)$/;
const ARTICLE = /^(Article|NewsArticle|BlogPosting|TechArticle|ScholarlyArticle|Report)$/;
const DATE_TEXT = /\b(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2}|(January|February|March|April|May|June|July|August|September|October|November|December|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık|January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})\b/i;

export const check: Check = {
  id: 'entity-clarity', group: 'geo', title: 'Entity clarity & trust signals', weight: 3,
  async run({ $, rawText }) {
    const j = parseJsonLd($);
    const entities = j.items.filter((i) => typesOf(i).some((t) => ORG.test(t)));
    const ent = entities[0];
    const isArticle = j.items.some((i) => typesOf(i).some((t) => ARTICLE.test(t))) || $('meta[property="og:type"]').attr('content') === 'article';
    const sameAs = ent ? [ent['sameAs']].flat().filter(Boolean) : [];
    const hasLogo = !!ent?.['logo'] || j.items.some((i) => i['publisher']?.['logo']);
    const link = (re: RegExp) => $('a[href]').toArray().map((a) => ({ href: $(a).attr('href')!, text: $(a).text().trim() })).filter((l) => re.test(l.href) || re.test(l.text)).slice(0, 3);
    const about = link(/about|hakk[iı]m[iı]z|hakk[iı]nda|kurumsal|biz kimiz/i);
    const contact = link(/contact|ileti[sş]im|bize ula[sş][iı]n/i);
    const art = j.items.find((i) => typesOf(i).some((t) => ARTICLE.test(t)));
    const authorSchema = art?.['author'] ? [art['author']].flat().map((a: any) => a?.name ?? String(a)).join(', ') : null;
    const authorHtml = $('meta[name="author" i]').attr('content') || $('[rel="author"], [itemprop="author"], .author, .byline, [class*="author-name"]').first().text().trim() || null;
    const datePub = art?.['datePublished'] ?? $('meta[property="article:published_time"]').attr('content');
    const dateMod = art?.['dateModified'] ?? $('meta[property="article:modified_time"]').attr('content');
    const timeTag = $('time[datetime]').first().attr('datetime');
    const visibleDate = DATE_TEXT.exec(rawText.slice(0, 6000))?.[0];

    let pts = 0, max = 0;
    const ev: { label: string; value: string }[] = [];
    const row = (label: string, good: boolean, value: string, w: number) => { max += w; if (good) pts += w; ev.push({ label, value: `${good ? '✓' : '✗'} ${value}` }); };
    row('Organization/Person/LocalBusiness schema', !!ent, ent ? `${typesOf(ent).join('/')}${ent['name'] ? ` "${ent['name']}"` : ''}` : 'not found', 30);
    row('sameAs profile links', sameAs.length > 0, sameAs.length ? sameAs.slice(0, 5).join(', ') : 'none (link your social/Wikipedia/Wikidata profiles)', 20);
    row('logo in schema', hasLogo, hasLogo ? 'present' : 'missing', 10);
    row('About page linked', about.length > 0, about[0]?.href ?? 'no link found', 10);
    row('Contact page linked', contact.length > 0, contact[0]?.href ?? 'no link found', 10);
    if (isArticle) {
      row('author', !!(authorSchema || authorHtml), authorSchema ?? authorHtml ?? 'missing', 10);
      row('datePublished / dateModified', !!(datePub && dateMod), `${datePub ?? 'no published date'} / ${dateMod ?? 'no modified date'}`, 5);
      row('visible date', !!(visibleDate || timeTag), visibleDate ?? timeTag ?? 'none', 5);
    } else {
      row('visible date or <time>', !!(visibleDate || timeTag), visibleDate ?? timeTag ?? 'none (fine for non-article pages)', 5);
    }
    const score = Math.round((pts / max) * 100);
    const data = { isArticle, sameAs: sameAs.length, hasEntity: !!ent };
    const missingCore = !ent;
    const s = `Entity score ${score}/100${isArticle ? ' (article page)' : ''}`;
    if (score >= 75) return ok(s, ev, { data });
    const fix = 'Add Organization (or Person/LocalBusiness) JSON-LD with name, logo and sameAs links to your official profiles; link About and Contact pages; on articles show author and dates.';
    return (missingCore && score < 40 ? fail : warn)(`${s}${missingCore ? ' — AI engines cannot tell who is behind this site' : ''}`, ev, fix, score, { data });
  },
};
