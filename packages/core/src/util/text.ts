import * as cheerio from 'cheerio';

const JUNK = 'script,style,noscript,template,svg,iframe,canvas,head';
const CHROME = 'nav,header,footer,aside,form,[role=navigation],[role=banner],[role=contentinfo]';

export const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();

const BLOCKS =
  'address,article,aside,blockquote,br,button,dd,details,dialog,div,dl,dt,fieldset,figcaption,figure,footer,form,h1,h2,h3,h4,h5,h6,header,hr,label,legend,li,main,nav,ol,option,p,pre,section,select,summary,table,tbody,td,tfoot,th,thead,tr,ul';

/** cheerio's .text() glues adjacent blocks ("Aday Hattı</a><a>İşe" → "Aday Hattıİşe"); pad block edges like a browser does. */
function padBlocks($: cheerio.CheerioAPI): void {
  $(BLOCKS).each((_, e) => {
    $(e).prepend(' ').append(' ');
  });
  // nav links are inline <a>s laid out as separate items; keep them apart too
  $('a').each((_, e) => {
    $(e).after(' ');
  });
}

/** All human-visible text present in the raw HTML (no JS executed). */
export function visibleText(html: string): string {
  const $ = cheerio.load(html);
  $(JUNK).remove();
  padBlocks($);
  $('[hidden],[aria-hidden=true]').remove();
  return normalize($('body').text());
}

/** Text of the main content area (main/article, else body minus navigation chrome). */
export function mainText(html: string): string {
  return normalize(mainRoot(html).text);
}

export function mainRoot(html: string): { $: cheerio.CheerioAPI; el: cheerio.Cheerio<any>; text: string } {
  const $ = cheerio.load(html);
  $(JUNK).remove();
  padBlocks($);
  let el = $('main, [role=main], article').first();
  const bodyLen = normalize($('body').text()).length;
  if (!el.length || normalize(el.text()).length < bodyLen * 0.2) {
    $(CHROME).remove();
    el = $('body');
  }
  return { $, el, text: el.text() };
}

export function words(text: string): string[] {
  return text.toLocaleLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
}

export const wordCount = (text: string) => words(text).length;

export function sentences(text: string): string[] {
  return normalize(text).split(/(?<=[.!?…])\s+(?=[\p{Lu}\p{N}"“'‘(])/u).filter(Boolean);
}

export function snippet(text: string, n = 280): string {
  const t = normalize(text);
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}
