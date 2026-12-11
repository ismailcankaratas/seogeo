/**
 * Turkish layer for the English strings that come from @seogeo/core.
 * Titles are keyed by check id. Summaries and fixes are matched by anchored patterns; compound
 * summaries ("a; b; c") are translated part by part. If any part has no rule, the whole string
 * falls back to the original English so we never show half-translated sentences.
 */
import type { Lang } from './i18n';

export const TITLES_TR: Record<string, string> = {
  // GEO
  'ai-crawlers': 'Yapay zekâ botu erişimi (robots.txt)',
  'ai-eye-view': 'Yapay zekânın gözü: JavaScript olmadan görünenler',
  'ai-bot-http': 'Yapay zekâ botları: gerçek HTTP yanıtı (WAF/CDN)',
  'entity-clarity': 'Kimlik netliği ve güven sinyalleri',
  'llm-quality': 'Yapay zekâ içerik incelemesi (E-E-A-T, niyet, okunurluk)',
  'ai-visibility': 'Yapay zekâ görünürlük yoklaması (tek model tahmini)',
  citability: 'Alıntılanabilirlik (yanıta hazır içerik)',
  'llms-txt': 'llms.txt / llms-full.txt',
  // SEO
  canonical: 'Kanonik URL',
  charset: 'Karakter kodlaması',
  'content-length': 'Ana içerik uzunluğu',
  headings: 'Başlık yapısı',
  hreflang: 'hreflang',
  iframes: 'Iframe’ler',
  'images-alt': 'Görseller: ALT metni',
  'images-dimensions': 'Görseller: genişlik/yükseklik (kayma)',
  'images-lazy': 'Görseller: geç yükleme',
  keywords: 'Anahtar kelime sıklığı',
  lang: 'Dil özniteliği',
  'links-blank': 'Bağlantılar: noopener olmadan target=_blank',
  'links-empty': 'Bağlantılar: boş href ve bağlantı metni',
  'links-external': 'Bağlantılar: dış dofollow',
  'links-summary': 'Bağlantılar: iç ve dış',
  'meta-description': 'Meta açıklama',
  'meta-robots': 'Meta robots ve X-Robots-Tag',
  'meta-title': 'Meta başlık',
  'social-tags': 'Open Graph ve Twitter Card',
  'structured-data': 'Yapılandırılmış veri (schema.org)',
  tables: 'Tablolar',
  viewport: 'Mobil görünüm alanı (viewport)',
  // Tech
  'cache-headers': 'Önbellek başlıkları',
  compression: 'Sıkıştırma',
  'dns-records': 'DNS kayıtları',
  'domain-age': 'Alan adı yaşı ve bitiş tarihi (RDAP)',
  favicon: 'Favicon ve uygulama ikonları',
  'googlebot-access': 'Googlebot erişilebilirliği',
  'https-ssl': 'HTTPS / SSL sertifikası',
  'not-found-page': '404 sayfası davranışı',
  'page-size': 'Sayfa boyutu ve kod/metin oranı',
  redirects: 'Yönlendirmeler (http→https, www, zincir)',
  'robots-txt': 'robots.txt',
  'security-headers': 'Güvenlik başlıkları',
  'server-timing': 'Sunucu yanıt süresi',
  sitemap: 'XML site haritası',
  // Perf
  pagespeed: 'Google PageSpeed Insights',
};

type Rule = [RegExp, string | ((...m: string[]) => string)];
const R = (src: string): RegExp => new RegExp(`^${src}$`, 's');

/** Summary and fix rules. Order matters only when two patterns could match the same text. */
const RULES: Rule[] = [
  // ── GEO: ai-crawlers
  [R('No robots\\.txt — every AI crawler is allowed by default'), 'robots.txt yok: tüm yapay zekâ botlarına varsayılan olarak izin verilir'],
  [R('(.+) blocked — (?:you|this page) cannot be cited or fetched live by those AI assistants'), (_, b) => `${b} engelli: bu yapay zekâ asistanları sayfayı kaynak gösteremez ve anlık çekemez`],
  [R('Allow search/answer bots \\((.+)\\) in robots\\.txt\\. Blocking training bots is a separate, legitimate choice; blocking search bots removes you from AI answers\\.'),
    (_, b) => `robots.txt’de arama/yanıt botlarına (${b}) izin verin. Eğitim botlarını engellemek ayrı ve meşru bir tercihtir; arama botlarını engellemek sizi yapay zekâ yanıtlarından çıkarır.`],
  [R('Training bots blocked \\((.+)\\); search/answer bots allowed'), (_, b) => `Eğitim botları engelli (${b}); arama/yanıt botları izinli`],
  [R('This is a valid opt-out of model training and keeps you citable\\. Just be sure it is deliberate: GPTBot/ClaudeBot blocks do not remove you from live AI search\\.'),
    'Bu, model eğitiminden geçerli bir çıkış yoludur ve kaynak gösterilebilir kalırsınız. Bilinçli bir karar olduğundan emin olun: GPTBot/ClaudeBot engeli sizi canlı yapay zekâ aramasından çıkarmaz.'],
  [R('All major AI search and training crawlers are allowed'), 'Tüm büyük yapay zekâ arama ve eğitim botlarına izin var'],
  // ── GEO: ai-eye-view
  [R('Only (\\d+)% of your content is visible without JavaScript( \\(estimate\\))?\\. GPTBot, ClaudeBot and most AI crawlers do not run JS — they see an empty shell\\.'),
    (_, p, e) => `İçeriğinizin yalnızca %${p}’i JavaScript olmadan görünüyor${e ? ' (tahmin)' : ''}. GPTBot, ClaudeBot ve çoğu yapay zekâ botu JS çalıştırmaz; boş bir kabuk görürler.`],
  [R('(\\d+)% of content visible without JavaScript( \\(estimate\\))?'), (_, p, e) => `İçeriğin %${p}’i JavaScript olmadan görünüyor${e ? ' (tahmin)' : ''}`],
  [R('(\\d+)% of content is visible without JavaScript( \\(estimate\\))?'), (_, p, e) => `İçeriğin %${p}’i JavaScript olmadan görünüyor${e ? ' (tahmin)' : ''}`],
  [R('Server-side render \\(SSR/SSG\\) or pre-render the main content so it is present in the initial HTML\\.'), 'Ana içeriği sunucu tarafında oluşturun (SSR/SSG) ya da önceden oluşturun; ilk HTML’de yer alsın.'],
  [R('Move key content \\(headings, answers, product info\\) into server-rendered HTML\\.'), 'Kilit içeriği (başlıklar, yanıtlar, ürün bilgisi) sunucuda oluşturulan HTML’e taşıyın.'],
  // ── GEO: ai-bot-http
  [R('Baseline request already fails; AI-bot test is inconclusive'), 'Temel istek zaten başarısız; yapay zekâ botu testi sonuçsuz'],
  [R('Fix the page status first\\.'), 'Önce sayfanın durum kodunu düzeltin.'],
  [R('(.+) gets? blocked at the server \\(HTTP (.+?)\\) even if robots\\.txt allows them'), (_, b, s) => `${b} sunucuda engelleniyor (HTTP ${s}), robots.txt izin verse bile`],
  [R('Your CDN/WAF \\(Cloudflare "AI bots" rules, bot-fight mode, rate limits\\) is blocking AI crawlers\\. Allowlist them if you want AI visibility\\.'),
    'CDN/WAF’ınız (Cloudflare "AI bots" kuralları, bot-fight modu, hız sınırları) yapay zekâ botlarını engelliyor. Yapay zekâda görünmek istiyorsanız onları izin listesine ekleyin.'],
  [R('AI crawler user-agents receive the same page as browsers'), 'Yapay zekâ botları tarayıcılarla aynı sayfayı alıyor'],
  // ── GEO: entity-clarity
  [R('Entity score (\\d+)/100( \\(article page\\))?( — AI engines cannot tell who is behind this site)?'),
    (_, s, a, m) => `Kimlik puanı ${s}/100${a ? ' (makale sayfası)' : ''}${m ? ': yapay zekâ motorları sitenin arkasında kimin olduğunu anlayamıyor' : ''}`],
  [R('Add Organization \\(or Person/LocalBusiness\\) JSON-LD with name, logo and sameAs links to your official profiles; link About and Contact pages; on articles show author and dates\\.'),
    'Ad, logo ve resmî profillerinize sameAs bağlantıları içeren Organization (veya Person/LocalBusiness) JSON-LD ekleyin; Hakkımızda ve İletişim sayfalarına bağlantı verin; makalelerde yazar ve tarihleri gösterin.'],
  // ── GEO: llm-quality / ai-visibility
  [R('Skipped — set ANTHROPIC_API_KEY to enable the LLM content review'), 'Atlandı: LLM içerik incelemesi için ANTHROPIC_API_KEY tanımlayın'],
  [R('Skipped — not enough text to review'), 'Atlandı: incelenecek kadar metin yok'],
  [R('AI review (\\d+)/100 \\(E-E-A-T (.+?), intent (.+?), readability (.+?)\\)'), (_, s, e, i, r) => `Yapay zekâ incelemesi ${s}/100 (E-E-A-T ${e}, niyet ${i}, okunurluk ${r})`],
  [R('See the prioritised action plan\\.'), 'Önceliklendirilmiş eylem planına bakın.'],
  [R('LLM review failed: (.+)'), (_, e) => `LLM incelemesi başarısız: ${e}`],
  [R('Skipped — set ANTHROPIC_API_KEY to enable the AI visibility probe'), 'Atlandı: görünürlük yoklaması için ANTHROPIC_API_KEY tanımlayın'],
  [R('Could not infer a brand/category from this page'), 'Bu sayfadan marka/kategori çıkarılamadı'],
  [R('(.+) mentioned in (\\d)/5 buyer questions(?:; competitors: (.+))?'), (_, b, n, c) => `${b}, 5 alıcı sorusunun ${n} tanesinde geçiyor${c ? `; rakipler: ${c}` : ''}`],
  [R('Build entity signals \\(schema, sameAs, third-party mentions, comparison/FAQ content\\) so models associate your brand with these questions\\.'),
    'Modellerin markanızı bu sorularla ilişkilendirmesi için kimlik sinyalleri kurun (schema, sameAs, üçüncü taraf anılmaları, karşılaştırma/SSS içeriği).'],
  [R('AI visibility probe failed: (.+)'), (_, e) => `Görünürlük yoklaması başarısız: ${e}`],
  // ── GEO: citability
  [R('Too little content \\((\\d+) words\\) to judge citability'), (_, n) => `Alıntılanabilirliği değerlendirmek için içerik az (${n} kelime)`],
  [R('Citability (\\d+)/100 — (\\d+) question headings, (\\d+)/(\\d+) answer-first, (\\d+) stats, (\\d+) citations'),
    (_, s, q, a, b, st, c) => `Alıntılanabilirlik ${s}/100: ${q} soru başlığı, ${a}/${b} yanıtla başlayan bölüm, ${st} istatistik, ${c} kaynak`],
  [R('To be quoted by AI answers: (.+)\\.'), (_, list) => {
    const map: Record<string, string> = {
      'turn some headings into the questions people ask': 'bazı başlıkları insanların sorduğu sorulara çevirin',
      'lead each section with a one-sentence direct answer': 'her bölüme tek cümlelik doğrudan bir yanıtla başlayın',
      'add lists or tables': 'liste veya tablo ekleyin',
      'back claims with concrete numbers': 'iddiaları somut sayılarla destekleyin',
      'cite and link your sources': 'kaynaklarınızı belirtip bağlantı verin',
      'add FAQPage schema where you answer questions': 'soru yanıtladığınız yerlere FAQPage schema ekleyin',
    };
    const parts = list.split('; ').map((p) => map[p]);
    return parts.every(Boolean) ? `Yapay zekâ yanıtlarında alıntılanmak için: ${parts.join('; ')}.` : MISS;
  }],
  // ── GEO: llms-txt
  [R('No llms\\.txt'), 'llms.txt yok'],
  [R('Optional: publish /llms\\.txt .+'), 'İsteğe bağlı: /llms.txt yayımlayın (H1 başlık, > özet, ardından önemli sayfalara markdown bağlantılar). Büyük yapay zekâ sağlayıcılarının hiçbiri llms.txt okuduğunu doğrulamadı; sıralama faktörü değil, ucuz bir denemedir.'],
  [R('llms\\.txt present but (.+)'), (_, list) => {
    const map: Record<string, string> = { 'does not start with an H1 title': 'H1 başlıkla başlamıyor', 'no "> summary" blockquote': '"> özet" alıntısı yok', 'no markdown links': 'markdown bağlantı yok' };
    const parts = list.split(', ').map((p) => map[p]);
    return parts.every(Boolean) ? `llms.txt var ama ${parts.join(', ')}` : MISS;
  }],
  [R('Follow the llmstxt\\.org format: .+'), 'llmstxt.org biçimini izleyin: "# Başlık", "> özet", ardından "- [Sayfa](url): açıklama" bölümleri.'],
  [R('llms\\.txt is valid \\((\\d+) links\\)( \\+ llms-full\\.txt)?'), (_, n, f) => `llms.txt geçerli (${n} bağlantı)${f ?? ''}`],

  // ── SEO
  [R('No canonical link'), 'Kanonik bağlantı yok'],
  [R('Add <link rel="canonical" href="…"> pointing to the preferred URL\\.'), 'Tercih edilen URL’yi gösteren <link rel="canonical" href="…"> ekleyin.'],
  [R('Multiple canonical links'), 'Birden fazla kanonik bağlantı'],
  [R('Keep exactly one canonical link\\.'), 'Yalnızca bir kanonik bağlantı bırakın.'],
  [R('Canonical is relative'), 'Kanonik adres göreli'],
  [R('Use an absolute URL in the canonical tag\\.'), 'Kanonik etikette mutlak URL kullanın.'],
  [R('Canonical points to a different URL'), 'Kanonik adres farklı bir URL’yi gösteriyor'],
  [R('Confirm this is intentional — this page will be treated as a duplicate of the canonical\\.'), 'Bilinçli olduğundan emin olun: bu sayfa kanonik adresin kopyası sayılır.'],
  [R('Self-referencing canonical'), 'Kendini gösteren kanonik adres'],
  [R('No charset declared'), 'Karakter kodlaması belirtilmemiş'],
  [R('UTF-8 declared'), 'UTF-8 belirtilmiş'],
  [R('Use UTF-8 \\(essential for Turkish and other non-ASCII text\\)\\.'), 'UTF-8 kullanın (Türkçe ve ASCII dışı metinler için şart).'],
  [R('Thin content: only (\\d+) words'), (_, n) => `Zayıf içerik: yalnızca ${n} kelime`],
  [R('Light content: (\\d+) words'), (_, n) => `Hafif içerik: ${n} kelime`],
  [R('(\\d+) words of main content'), (_, n) => `${n} kelimelik ana içerik`],
  [R('Aim for 300\\+ words of substantive content for informational pages\\.'), 'Bilgi sayfalarında 300+ kelimelik dolu içerik hedefleyin.'],
  [R('No H1 heading'), 'H1 başlık yok'],
  [R('Add exactly one H1 describing the page\\.'), 'Sayfayı anlatan tek bir H1 ekleyin.'],
  [R('(\\d+) H1s'), (_, n) => `${n} adet H1`],
  [R('(\\d+) empty heading\\(s\\)'), (_, n) => `${n} boş başlık`],
  [R('(\\d+) heading\\(s\\) over (\\d+) chars'), (_, n, c) => `${c} karakteri aşan ${n} başlık`],
  [R('(\\d+) skipped level\\(s\\) e\\.g\\. (H\\d→H\\d)'), (_, n, e) => `${n} atlanan seviye (ör. ${e})`],
  [R('Use one H1, keep headings under 70 chars, and do not skip levels\\.'), 'Tek H1 kullanın, başlıkları 70 karakterin altında tutun ve seviye atlamayın.'],
  [R('One H1 and a clean hierarchy \\((\\d+) headings\\)'), (_, n) => `Tek H1 ve temiz hiyerarşi (${n} başlık)`],
  [R('No hreflang annotations \\(fine for single-language sites\\)'), 'hreflang yok (tek dilli siteler için sorun değil)'],
  [R('No iframes'), 'Iframe yok'],
  [R('(\\d+) iframe\\(s\\)'), (_, n) => `${n} iframe`],
  [R('No <img> elements'), '<img> öğesi yok'],
  [R('All (\\d+) images have an alt attribute'), (_, n) => `${n} görselin hepsinde alt özniteliği var`],
  [R('(\\d+) of (\\d+) images have no alt attribute'), (_, a, b) => `${b} görselden ${a} tanesinde alt özniteliği yok`],
  [R('Describe each meaningful image in alt; use alt="" for purely decorative ones\\.'), 'Anlamlı her görseli alt ile tarif edin; yalnızca süs olanlarda alt="" kullanın.'],
  [R('All (\\d+) images declare width and height'), (_, n) => `${n} görselin hepsinde genişlik ve yükseklik var`],
  [R('(\\d+) of (\\d+) images lack width/height \\(causes layout shift\\)'), (_, a, b) => `${b} görselden ${a} tanesinde genişlik/yükseklik yok (sayfa kayması yaratır)`],
  [R('Set width and height attributes \\(or CSS aspect-ratio\\) so the browser reserves space\\.'), 'Tarayıcı yer ayırsın diye width ve height (ya da CSS aspect-ratio) verin.'],
  [R('Only (\\d+) image\\(s\\); lazy loading not relevant'), (_, n) => `Yalnızca ${n} görsel; geç yükleme gerekmiyor`],
  [R('No images use native lazy loading'), 'Hiçbir görsel yerel geç yükleme kullanmıyor'],
  [R('Add loading="lazy" to below-the-fold images\\.'), 'Ekranın altında kalan görsellere loading="lazy" ekleyin.'],
  [R('The first image is lazy-loaded \\(can hurt LCP\\)'), 'İlk görsel geç yükleniyor (LCP’ye zarar verebilir)'],
  [R('(\\d+) of (\\d+) images are lazy-loaded'), (_, a, b) => `${b} görselden ${a} tanesi geç yükleniyor`],
  [R('Not enough text to analyse keywords'), 'Anahtar kelime analizi için yeterli metin yok'],
  [R('Top terms: (.+)'), (_, t) => `En sık terimler: ${t}`],
  [R('Possible keyword stuffing: (.+)'), (_, t) => `Olası anahtar kelime doldurma: ${t}`],
  [R('<html> has no lang attribute'), '<html> öğesinde lang özniteliği yok'],
  [R('lang="(.+)"'), (_, l) => `lang="${l}"`],
  [R('All target="_blank" links are safe'), 'Tüm target="_blank" bağlantılar güvenli'],
  [R('No empty hrefs or anchorless links'), 'Boş href veya metinsiz bağlantı yok'],
  [R('No external links'), 'Dış bağlantı yok'],
  [R('(\\d+) of (\\d+) external links are dofollow'), (_, a, b) => `${b} dış bağlantıdan ${a} tanesi dofollow`],
  [R('(\\d+) internal, (\\d+) external links'), (_, a, b) => `${a} iç, ${b} dış bağlantı`],
  [R('(\\d+) internal, (\\d+) external links — very few internal links'), (_, a, b) => `${a} iç, ${b} dış bağlantı: iç bağlantı çok az`],
  [R('Link to related pages so crawlers and users can discover more of your site\\.'), 'Botlar ve kullanıcılar sitenizi keşfetsin diye ilgili sayfalara bağlantı verin.'],
  [R('No meta description'), 'Meta açıklama yok'],
  [R('Add a meta description of 70-160 characters that sells the click\\.'), 'Tıklamayı kazandıran 70–160 karakterlik bir meta açıklama ekleyin.'],
  [R('Description is short \\((\\d+) chars\\)'), (_, n) => `Açıklama kısa (${n} karakter)`],
  [R('Description is long \\((\\d+) chars\\) and will be truncated'), (_, n) => `Açıklama uzun (${n} karakter), kesilecek`],
  [R('Description length is good \\((\\d+) chars\\)'), (_, n) => `Açıklama uzunluğu iyi (${n} karakter)`],
  [R('Expand to 70-160 characters\\.'), '70–160 karaktere çıkarın.'],
  [R('Shorten to ≤160 characters\\.'), '160 karakter veya altına kısaltın.'],
  [R('Page is set to noindex — it will not appear in search results'), 'Sayfa noindex: arama sonuçlarında görünmeyecek'],
  [R('Indexable and followable'), 'Dizine eklenebilir ve takip edilebilir'],
  [R('No restrictive robots directives \\(indexable by default\\)'), 'Kısıtlayıcı robots yönergesi yok (varsayılan olarak dizine eklenebilir)'],
  [R('No <title> tag'), '<title> etiketi yok'],
  [R('Title is short \\((\\d+) chars\\)'), (_, n) => `Başlık kısa (${n} karakter)`],
  [R('Title is long \\((\\d+) chars\\) and may be truncated in results'), (_, n) => `Başlık uzun (${n} karakter), sonuçlarda kesilebilir`],
  [R('Title length is good \\((\\d+) chars\\)'), (_, n) => `Başlık uzunluğu iyi (${n} karakter)`],
  [R('Aim for 30-60 characters and put the main topic first\\.'), '30–60 karakter hedefleyin, ana konuyu başa koyun.'],
  [R('Shorten to ~60 characters\\.'), 'Yaklaşık 60 karaktere kısaltın.'],
  [R('No Open Graph / Twitter Card tags — shared links will look bare'), 'Open Graph / Twitter Card etiketi yok: paylaşılan bağlantılar çıplak görünür'],
  [R('Missing: (.+)'), (_, m) => `Eksik: ${m}`],
  [R('Add the missing tags: (.+)\\.'), (_, m) => `Eksik etiketleri ekleyin: ${m}.`],
  [R('All key social tags present \\((\\d+) total\\)'), (_, n) => `Tüm temel sosyal etiketler var (toplam ${n})`],
  [R('No structured data found'), 'Yapılandırılmış veri bulunamadı'],
  [R('Found: (.+)'), (_, t) => `Bulunanlar: ${t}`],
  [R('Add JSON-LD \\(Organization, WebSite, Article, Product, FAQPage…\\) — it is the clearest signal for search and AI engines\\.'),
    'JSON-LD ekleyin (Organization, WebSite, Article, Product, FAQPage…): arama ve yapay zekâ motorları için en net sinyaldir.'],
  [R('No tables'), 'Tablo yok'],
  [R('(\\d+) table\\(s\\) — good for AI extraction when they have headers'), (_, n) => `${n} tablo: başlık satırı varsa yapay zekâ için iyi`],
  [R('No viewport meta tag — page is not mobile-friendly'), 'Viewport meta etiketi yok: sayfa mobil uyumlu değil'],
  [R('Responsive viewport set'), 'Duyarlı viewport tanımlı'],
  [R('Viewport blocks zooming \\(accessibility issue\\)'), 'Viewport yakınlaştırmayı engelliyor (erişilebilirlik sorunu)'],

  // ── Tech
  [R('Cache-Control: no-store \\(HTML is never cached\\)'), 'Cache-Control: no-store (HTML hiç önbelleğe alınmıyor)'],
  [R('No caching headers on the HTML'), 'HTML’de önbellek başlığı yok'],
  [R('Caching/validation headers present'), 'Önbellek/doğrulama başlıkları var'],
  [R('HTML is compressed with (.+)'), (_, e) => `HTML ${e} ile sıkıştırılmış`],
  [R('HTML is served uncompressed'), 'HTML sıkıştırılmadan sunuluyor'],
  [R('Enable Brotli or gzip on your server/CDN\\.'), 'Sunucu/CDN’de Brotli veya gzip’i açın.'],
  [R('Not compressed, but the document is tiny'), 'Sıkıştırılmamış ama belge çok küçük'],
  [R('RDAP data not available for (.+?) \\(some registries, e\\.g\\. \\.tr, do not publish RDAP\\)'), (_, d) => `${d} için RDAP verisi yok (bazı kayıt kuruluşları, ör. .tr, RDAP yayımlamıyor)`],
  [R('Domain expires in (\\d+) days'), (_, n) => `Alan adının süresi ${n} gün sonra doluyor`],
  [R('(\\d+(?:\\.\\d)?) years old, expires in (\\d+) days'), (_, y, n) => `${y} yaşında, ${n} gün sonra sona eriyor`],
  [R('No favicon found'), 'Favicon bulunamadı'],
  [R('Favicon present, but no apple-touch-icon'), 'Favicon var ama apple-touch-icon yok'],
  [R('Favicon, apple-touch-icon present'), 'Favicon ve apple-touch-icon var'],
  [R('Add a 180×180 apple-touch-icon\\.'), '180×180 bir apple-touch-icon ekleyin.'],
  [R('Googlebot can fetch and index this page'), 'Googlebot bu sayfayı çekip dizine ekleyebilir'],
  [R('Resolve the conflicts above so Google can crawl and index the page\\.'), 'Google sayfayı tarayıp dizine ekleyebilsin diye yukarıdaki çelişkileri giderin.'],
  [R('canonical points elsewhere'), 'kanonik adres başka yeri gösteriyor'],
  [R('Site is served over plain HTTP'), 'Site düz HTTP ile sunuluyor'],
  [R('Valid certificate, (\\d+) days left \\((.+)\\)'), (_, n, p) => `Geçerli sertifika, ${n} gün kaldı (${p})`],
  [R('Certificate expires in (\\d+) days'), (_, n) => `Sertifikanın süresi ${n} gün sonra doluyor`],
  [R('Renew soon and automate renewal\\.'), 'Yakında yenileyin ve yenilemeyi otomatikleştirin.'],
  [R('Real (\\d+) for missing pages'), (_, s) => `Olmayan sayfalar için gerçek ${s}`],
  [R('Soft 404: missing URLs return 200 OK'), 'Yumuşak 404: olmayan URL’ler 200 OK dönüyor'],
  [R('Soft 404: missing URLs redirect to the homepage with 200'), 'Yumuşak 404: olmayan URL’ler 200 ile ana sayfaya yönleniyor'],
  [R('(\\d+(?:\\.\\d)?) KB HTML, (\\d+(?:\\.\\d)?)% text'), (_, k, p) => `${k} KB HTML, %${p} metin`],
  [R('text is only (\\d+(?:\\.\\d)?)% of the HTML'), (_, p) => `metin HTML’in yalnızca %${p}’i`],
  [R('Trim inline scripts/styles and markup bloat; move code to cached external files\\.'), 'Satır içi betik/stil ve şişkin işaretlemeyi azaltın; kodu önbelleğe alınan dış dosyalara taşıyın.'],
  [R('Clean redirects \\((\\d+) hops?\\)'), (_, n) => `Temiz yönlendirme (${n} adım)`],
  [R('No redirect needed; http→https and www are consistent'), 'Yönlendirme gerekmiyor; http→https ve www tutarlı'],
  [R('Redirect http→https with a single 301, and pick one of www/non-www as canonical host\\.'), 'http→https için tek bir 301 kullanın ve www/www’siz adreslerden birini kanonik seçin.'],
  [R('robots\\.txt present, sitemap declared, page crawlable'), 'robots.txt var, site haritası belirtilmiş, sayfa taranabilir'],
  [R('robots\\.txt exists but declares no Sitemap'), 'robots.txt var ama Sitemap belirtmiyor'],
  [R('This page is blocked for Googlebot by robots\\.txt'), 'Bu sayfa robots.txt ile Googlebot’a kapalı'],
  [R('All 5 security headers present'), '5 güvenlik başlığının hepsi var'],
  [R('(\\d)/5 security headers \\(missing (.+)\\)'), (_, n, m) => `5 güvenlik başlığından ${n} tanesi var (eksik: ${m})`],
  [R('(\\d)/5 security headers present'), (_, n) => `5 güvenlik başlığından ${n} tanesi var`],
  [R('TTFB (.+) is above the 800 ms target'), (_, t) => `TTFB ${t}, 800 ms hedefinin üstünde`],
  [R('Slow server: TTFB (.+)'), (_, t) => `Yavaş sunucu: TTFB ${t}`],
  [R('TTFB (.+)'), (_, t) => `TTFB ${t}`],
  [R('Use full-page caching or a CDN\\.'), 'Tam sayfa önbellekleme ya da CDN kullanın.'],
  [R('Sitemap with (\\d+) URLs'), (_, n) => `${n} URL içeren site haritası`],
  [R('Sitemap index with (\\d+) sitemaps'), (_, n) => `${n} site haritası içeren dizin`],
  [R('Sitemap not reachable'), 'Site haritasına ulaşılamıyor'],
  [R('Publish /sitemap\\.xml and reference it from robots\\.txt\\.'), '/sitemap.xml yayımlayın ve robots.txt’de belirtin.'],
  [R('PageSpeed skipped: rate-limited \\(set PAGESPEED_API_KEY for more quota\\)'), 'PageSpeed atlandı: hız sınırına takıldı (daha fazla kota için PAGESPEED_API_KEY tanımlayın)'],
  [R('PageSpeed skipped: (.+)'), (_, w) => `PageSpeed atlandı: ${w}`],
  [R('Performance (\\S+), SEO (\\S+), A11y (\\S+), LCP (.+)'), (_, p, s, a, l) => `Performans ${p}, SEO ${s}, Erişilebilirlik ${a}, LCP ${l}`],
  [R('Open the Lighthouse opportunities: compress images, defer JS, reduce render-blocking resources\\.'), 'Lighthouse önerilerine bakın: görselleri sıkıştırın, JS’i erteleyin, oluşturmayı engelleyen kaynakları azaltın.'],
  [R('Add ((?:Strict-Transport-Security|X-Frame-Options|X-Content-Type-Options|Referrer-Policy): .+)'), (_, h) => `Ekleyin: ${h}`],
  [R('Add a Content-Security-Policy \\(start with report-only\\)'), 'Bir Content-Security-Policy ekleyin (report-only ile başlayın)'],
  // ── SEO / tech: remaining summaries and fixes
  [R('Charset is (.+), not UTF-8'), (_, c) => `Karakter kodlaması ${c}, UTF-8 değil`],
  [R('Add <meta charset="utf-8"> as the first element in <head>\\.'), '<head> içinde ilk öğe olarak <meta charset="utf-8"> ekleyin.'],
  [R('Pages with very little text rarely rank or get cited\\. Add genuinely useful, specific content\\.'), 'Çok az metin içeren sayfalar nadiren sıralanır veya alıntılanır. Gerçekten faydalı, somut içerik ekleyin.'],
  [R('hreflang issues: (.+)'), (_, l) => `hreflang sorunları: ${l!.split('; ').map((x) => x === 'missing x-default' ? 'x-default eksik' : x === 'no self-referencing entry' ? 'kendini gösteren kayıt yok' : x.replace(/^invalid codes: /, 'geçersiz kodlar: ')).join('; ')}`],
  [R('Add x-default, valid ISO codes, and a self-referencing entry\\.'), 'x-default, geçerli ISO kodları ve kendini gösteren bir kayıt ekleyin.'],
  [R('(\\d+) hreflang entries incl\\. x-default and self-reference'), (_, n) => `x-default ve kendini gösteren kayıt dahil ${n} hreflang kaydı`],
  [R('(\\d+) iframe\\(s\\), (\\d+) without a title'), (_, n, u) => `${n} iframe, ${u} tanesinde başlık yok`],
  [R('Add a title attribute to each iframe \\(accessibility\\)\\. Content inside iframes is usually not credited to your page\\.'), 'Her iframe’e title özniteliği ekleyin (erişilebilirlik). Iframe içindeki içerik genellikle sayfanıza sayılmaz.'],
  [R('Do not lazy-load the hero/LCP image; consider fetchpriority="high"\\.'), 'Ana görseli/LCP görselini geç yüklemeyin; fetchpriority="high" kullanmayı düşünün.'],
  [R('Keep any single term under ~3-4% of the text; write naturally\\.'), 'Hiçbir terimi metnin yaklaşık %3–4’ünün üstüne çıkarmayın; doğal yazın.'],
  [R('Add lang="en" \\(or "tr", …\\) to <html> — it helps search engines, screen readers and AI parsers\\.'), '<html> öğesine lang="tr" (veya "en", …) ekleyin; arama motorlarına, ekran okuyuculara ve yapay zekâ ayrıştırıcılarına yardımcı olur.'],
  [R('lang="(.+)" does not look like a valid BCP-47 tag'), (_, l) => `lang="${l}" geçerli bir BCP-47 koduna benzemiyor`],
  [R('Use a valid code such as en, en-US or tr\\.'), 'en, en-US veya tr gibi geçerli bir kod kullanın.'],
  [R('(\\d+) external link\\(s\\) open a new tab without rel="noopener"'), (_, n) => `${n} dış bağlantı rel="noopener" olmadan yeni sekmede açılıyor`],
  [R('Add rel="noopener noreferrer" \\(modern browsers imply noopener, older ones do not\\)\\.'), 'rel="noopener noreferrer" ekleyin (modern tarayıcılar noopener’ı varsayar, eskiler varsaymaz).'],
  [R('(\\d+) empty/placeholder href\\(s\\), (\\d+) link\\(s\\) without anchor text'), (_, a, b) => `${a} boş/yer tutucu href, bağlantı metni olmayan ${b} bağlantı`],
  [R('Give every link a real href and descriptive text \\(or aria-label for icon links\\)\\.'), 'Her bağlantıya gerçek bir href ve açıklayıcı metin verin (ikon bağlantılarında aria-label).'],
  [R('Page is nofollow — links on it pass no signals'), 'Sayfa nofollow: üzerindeki bağlantılar sinyal aktarmaz'],
  [R('Remove noindex from the meta robots tag / X-Robots-Tag header if this page should rank\\.'), 'Bu sayfa sıralanmalıysa meta robots etiketinden / X-Robots-Tag başlığından noindex’i kaldırın.'],
  [R('Remove nofollow unless intentional\\.'), 'Bilinçli değilse nofollow’u kaldırın.'],
  [R('Add a unique, descriptive <title> of 30-60 characters\\.'), '30–60 karakterlik, benzersiz ve açıklayıcı bir <title> ekleyin.'],
  [R('(\\d+) <title> tags found'), (_, n) => `${n} adet <title> etiketi bulundu`],
  [R('Keep exactly one <title>\\.'), 'Tam olarak bir <title> bırakın.'],
  [R('Add og:title, og:description, og:image, og:url and twitter:card\\.'), 'og:title, og:description, og:image, og:url ve twitter:card ekleyin.'],
  [R('(\\d+) JSON-LD block\\(s\\) fail to parse'), (_, n) => `${n} JSON-LD bloğu ayrıştırılamıyor`],
  [R('Fix the JSON syntax — invalid blocks are ignored by Google and AI parsers\\.'), 'JSON sözdizimini düzeltin; geçersiz bloklar Google ve yapay zekâ ayrıştırıcıları tarafından yok sayılır.'],
  [R('Add <meta name="viewport" content="width=device-width, initial-scale=1">\\.'), '<meta name="viewport" content="width=device-width, initial-scale=1"> ekleyin.'],
  [R('Viewport does not use width=device-width'), 'Viewport width=device-width kullanmıyor'],
  [R('Use width=device-width, initial-scale=1\\.'), 'width=device-width, initial-scale=1 kullanın.'],
  [R('Remove user-scalable=no / maximum-scale=1\\.'), 'user-scalable=no / maximum-scale=1 ayarını kaldırın.'],
  [R('Send Cache-Control and ETag/Last-Modified so repeat visits and crawlers can revalidate cheaply\\.'), 'Tekrar ziyaretler ve botlar ucuza doğrulayabilsin diye Cache-Control ve ETag/Last-Modified gönderin.'],
  [R('No A/AAAA records resolved'), 'A/AAAA kaydı çözümlenemedi'],
  [R('Check your DNS configuration\\.'), 'DNS ayarlarınızı kontrol edin.'],
  [R('(\\d+) A, (\\d+) AAAA, (\\d+) NS — (.+)'), (_, a, b, n, notes) => `${a} A, ${b} AAAA, ${n} NS: ${notes!.split(', ').map((x) => ({ 'IPv6 ✓': 'IPv6 var', 'no IPv6': 'IPv6 yok', 'MX ✓': 'MX var', 'no MX': 'MX yok', 'CAA ✓': 'CAA var', 'no CAA': 'CAA yok', 'SPF ✓': 'SPF var', 'no SPF': 'SPF yok' } as Record<string, string>)[x] ?? x).join(', ')}`],
  [R('RDAP returned unreadable data'), 'RDAP okunamayan veri döndürdü'],
  [R('Renew the domain and enable auto-renew\\.'), 'Alan adını yenileyin ve otomatik yenilemeyi açın.'],
  [R('(\\d+(?:\\.\\d)?) years old'), (_, y) => `${y} yaşında`],
  [R('age unknown(?:, expires in (\\d+) days)?'), (_, n) => (n ? `yaş bilinmiyor, ${n} gün sonra sona eriyor` : 'yaş bilinmiyor')],
  [R('Add <link rel="icon"> \\(and /favicon\\.ico\\) — Google shows it in mobile results\\.'), '<link rel="icon"> (ve /favicon.ico) ekleyin; Google bunu mobil sonuçlarda gösterir.'],
  [R('Googlebot gets HTTP (.+)'), (_, s) => `Googlebot HTTP ${s} alıyor`],
  [R('robots\\.txt blocks Googlebot'), 'robots.txt Googlebot’u engelliyor'],
  [R('noindex directive present'), 'noindex yönergesi var'],
  [R('noindex \\+ canonical conflict'), 'noindex ve canonical çelişiyor'],
  [R('status differs by UA \\((\\S+) for us, (\\S+) for Googlebot\\) — possible cloaking/WAF rule'), (_, a, b) => `durum kullanıcı aracısına göre değişiyor (bizde ${a}, Googlebot’ta ${b}): olası cloaking/WAF kuralı`],
  [R('Install a TLS certificate \\(free via Let\'s Encrypt\\) and redirect to HTTPS\\.'), 'Bir TLS sertifikası kurun (Let’s Encrypt ile ücretsiz) ve HTTPS’e yönlendirin.'],
  [R('Could not read the TLS certificate'), 'TLS sertifikası okunamadı'],
  [R('Check that port 443 is reachable\\.'), '443. portun erişilebilir olduğunu kontrol edin.'],
  [R('Certificate is not trusted: (.+)'), (_, e) => `Sertifika güvenilir değil: ${e}`],
  [R('Fix the certificate chain / reissue the certificate\\.'), 'Sertifika zincirini düzeltin veya sertifikayı yeniden düzenleyin.'],
  [R('Certificate does not match the hostname'), 'Sertifika alan adıyla eşleşmiyor'],
  [R('Reissue a certificate that covers this hostname\\.'), 'Bu alan adını kapsayan bir sertifika yeniden düzenleyin.'],
  [R('Renew now and automate renewal\\.'), 'Hemen yenileyin ve yenilemeyi otomatikleştirin.'],
  [R('Could not probe a non-existent URL'), 'Var olmayan bir URL yoklanamadı'],
  [R('Check availability\\.'), 'Erişilebilirliği kontrol edin.'],
  [R('Return a real 404 status for unknown URLs\\.'), 'Bilinmeyen URL’ler için gerçek 404 durumu döndürün.'],
  [R('Configure your server/app to send HTTP 404 for unknown URLs \\(wastes crawl budget and pollutes the index\\)\\.'), 'Sunucunuzu/uygulamanızı bilinmeyen URL’ler için HTTP 404 gönderecek şekilde ayarlayın (tarama bütçesini boşa harcar ve dizini kirletir).'],
  [R('Missing URL returned (\\S+) instead of 404'), (_, s) => `Olmayan URL 404 yerine ${s} döndürdü`],
  [R('Return 404 \\(or 410\\) for pages that do not exist\\.'), 'Var olmayan sayfalar için 404 (veya 410) döndürün.'],
  [R('HTML over 500 KB'), 'HTML 500 KB’ın üstünde'],
  [R('http:// does not redirect to https://'), 'http:// adresi https:// adresine yönlenmiyor'],
  [R('http→https uses (\\d+) \\(use 301/308\\)'), (_, s) => `http→https ${s} kullanıyor (301/308 kullanın)`],
  [R('(\\S+) and (\\S+) both serve content \\(duplicate hosts\\)'), (_, a, b) => `${a} ve ${b} ikisi de içerik sunuyor (yinelenen alan adı)`],
  [R('redirect chain has (\\d+) hops'), (_, n) => `yönlendirme zincirinde ${n} adım var`],
  [R('No valid robots\\.txt \\(HTTP (.+)\\)'), (_, s) => `Geçerli robots.txt yok (HTTP ${s})`],
  [R('Create /robots\\.txt with at least "User-agent: \\*" and a Sitemap: line\\.'), 'En az "User-agent: *" ve bir Sitemap: satırı içeren /robots.txt oluşturun.'],
  [R('Remove the matching Disallow rule if the page should be indexed\\.'), 'Sayfa dizine eklenmeliyse eşleşen Disallow kuralını kaldırın.'],
  [R('Add "Sitemap: https://your\\.site/sitemap\\.xml"\\.'), '"Sitemap: https://siteniz.com/sitemap.xml" satırını ekleyin.'],
  [R('Add caching/CDN or optimise backend work; target TTFB under 800 ms\\.'), 'Önbellekleme/CDN ekleyin veya arka uç işini hafifletin; TTFB’yi 800 ms altında tutmayı hedefleyin.'],
  [R('Sitemap responded but contains no URLs'), 'Site haritası yanıt verdi ama içinde URL yok'],
  [R('Make sure the sitemap is valid XML with <url><loc> or <sitemap><loc> entries\\.'), 'Site haritasının <url><loc> veya <sitemap><loc> kayıtları olan geçerli bir XML olduğundan emin olun.'],
  [R('PageSpeed returned no performance score'), 'PageSpeed performans puanı döndürmedi'],
  [R('Check could not run: (.+)'), (_, e) => `Kontrol çalışamadı: ${e}`],
];

const MISS = '\u0000';

function one(text: string): string | null {
  for (const [re, out] of RULES) {
    const m = re.exec(text);
    if (!m) continue;
    const v = typeof out === 'string' ? out : out(...(m as unknown as string[]));
    if (v !== MISS) return v;
  }
  return null;
}

/** Translate a core summary/fix string. Falls back to the English original. */
export function trText(lang: Lang, text: string | undefined): string | undefined {
  if (lang !== 'tr' || !text) return text;
  const whole = one(text);
  if (whole !== null) return whole;
  if (text.includes('; ')) {
    const parts = text.split('; ').map(one);
    if (parts.every((p): p is string => p !== null)) return parts.join('; ');
  }
  return text;
}

export const trTitle = (lang: Lang, id: string, title: string): string => (lang === 'tr' ? TITLES_TR[id] ?? title : title);

// ───────────────────────── Evidence (label + value) ─────────────────────────
// Labels and values are matched exactly or by anchored patterns. URLs, numbers, headers, code and raw
// page text are never touched; anything unmatched stays in English.

export interface EvidenceLike { label: string; value?: string }

const LABELS_TR: Record<string, string> = {
  'method': 'yöntem', 'visible without JS': 'JS olmadan görünen', 'words in raw HTML': 'ham HTML’deki kelime', 'words after rendering': 'oluşturma sonrası kelime',
  'RAW HTML TEXT (what most AI crawlers see)': 'HAM HTML METNİ (çoğu yapay zekâ botunun gördüğü)',
  'RENDERED TEXT (what a browser user sees)': 'OLUŞTURULMUŞ METİN (tarayıcıda görünen)',
  'note': 'not', 'caveat': 'uyarı', 'source': 'kaynak',
  'brand / category': 'marka / kategori', 'competitor mentioned': 'anılan rakip',
  'main content words': 'ana içerikteki kelime', 'question-style headings': 'soru biçimli başlıklar', 'answer-first paragraphs': 'önce yanıtlayan paragraflar',
  '  ✓ answer-first': '  ✓ önce yanıt', '  ✗ not answer-first': '  ✗ önce yanıt değil', 'lists / tables': 'liste / tablo',
  'statistics & numbers': 'istatistik ve sayılar', 'outbound citations': 'dış kaynak atıfları', 'FAQPage schema': 'FAQPage şeması', 'paragraphs': 'paragraflar',
  'total images': 'toplam görsel', 'markdown links': 'markdown bağlantıları', 'first lines': 'ilk satırlar',
  'title': 'başlık', 'length': 'uzunluk', 'extra title': 'fazladan başlık', 'description': 'açıklama',
  'E-E-A-T': 'E-E-A-T', 'Search intent': 'Arama niyeti', 'Readability': 'Okunurluk',
  'PARSE ERROR': 'AYRIŞTIRMA HATASI',
  'total <a>': 'toplam <a>', 'internal': 'iç', 'external': 'dış', 'mailto/tel/other': 'mailto/tel/diğer', 'internal sample': 'iç bağlantı örneği',
  'meta charset': 'meta charset', 'Content-Type header': 'Content-Type başlığı',
  'X-Robots-Tag header': 'X-Robots-Tag başlığı',
  'empty/placeholder href': 'boş/yer tutucu href', 'no anchor text': 'bağlantı metni yok',
  'page URL': 'sayfa URL’si', 'canonical': 'canonical',
  'Performance': 'Performans', 'Accessibility': 'Erişilebilirlik', 'Best practices': 'En iyi uygulamalar', 'strategy': 'strateji',
  'HTML size': 'HTML boyutu', 'visible text': 'görünen metin', 'text-to-code ratio': 'metin/kod oranı', 'words in main content': 'ana içerikteki kelime',
  'final URL': 'son URL', 'issuer': 'veren', 'subject': 'konu', 'valid until': 'geçerlilik sonu', 'protocol': 'protokol', 'host match': 'alan adı eşleşmesi',
  'url': 'URL', 'groups': 'grup', 'Sitemap lines': 'Sitemap satırları',
  'requested → final': 'istenen → son', 'http:// probe': 'http:// yoklaması',
  'DNS lookup': 'DNS sorgusu', 'TLS connect': 'TLS bağlantısı', 'total download': 'toplam indirme',
  'status as Googlebot': 'Googlebot olarak durum', 'noindex': 'noindex',
  'HTML size (decoded)': 'HTML boyutu (açılmış)',
  'HTTP status': 'HTTP durumu', 'declared in robots.txt': 'robots.txt’de bildirilmiş', 'child sitemaps': 'alt site haritaları', 'URLs': 'URL’ler', 'sample': 'örnek',
  'icon link': 'ikon bağlantısı', 'manifest': 'manifest',
  'probe': 'yoklama', 'status': 'durum', 'redirected to': 'yönlendirildi',
  'domain': 'alan adı', 'registered': 'kayıt tarihi', 'expires': 'bitiş tarihi',
  'Organization/Person/LocalBusiness schema': 'Organization/Person/LocalBusiness şeması', 'sameAs profile links': 'sameAs profil bağlantıları',
  'logo in schema': 'şemada logo', 'About page linked': 'Hakkında sayfası bağlı', 'Contact page linked': 'İletişim sayfası bağlı',
  'author': 'yazar', 'datePublished / dateModified': 'datePublished / dateModified', 'visible date': 'görünen tarih', 'visible date or <time>': 'görünen tarih veya <time>',
};

const KIND_TR: Record<string, string> = { training: 'eğitim', search: 'arama', user: 'kullanıcı' };

const LABEL_RULES: Rule[] = [
  [R('(.+) \\[(training|search|user)\\]'), (_, b, k) => `${b} [${KIND_TR[k!]}]`],
  [R('baseline \\((mobile|desktop) browser UA\\)'), (_, d) => `temel (${d === 'mobile' ? 'mobil' : 'masaüstü'} tarayıcı UA)`],
  [R('Q(\\d+) ✓ mentioned'), (_, n) => `S${n} ✓ anıldı`],
  [R('Q(\\d+) ✗ not mentioned'), (_, n) => `S${n} ✗ anılmadı`],
  [R('Action #(\\d+)'), (_, n) => `Eylem #${n}`],
  [R('table (\\d+)'), (_, n) => `tablo ${n}`],
  [R('… and (\\d+) more'), (_, n) => `… ve ${n} tane daha`],
  [R('(.+) probe'), (_, a) => `${a} yoklaması`],
  [R('this page for (Googlebot|\\*)'), (_, b) => `bu sayfa, ${b} için`],
];

const PURPOSE_TR: Record<string, string> = {
  'Collects content to train OpenAI models': 'OpenAI modellerini eğitmek için içerik toplar',
  'Indexes pages for ChatGPT search results and citations': 'ChatGPT arama sonuçları ve alıntıları için sayfaları dizinler',
  'Fetches a page live when a ChatGPT user asks about it': 'Bir ChatGPT kullanıcısı sorduğunda sayfayı anlık çeker',
  'Collects content to train Claude models': 'Claude modellerini eğitmek için içerik toplar',
  'Indexes pages to improve Claude search answers': 'Claude arama yanıtlarını iyileştirmek için sayfaları dizinler',
  'Fetches a page live when a Claude user asks about it': 'Bir Claude kullanıcısı sorduğunda sayfayı anlık çeker',
  'Indexes pages for Perplexity answers and citations': 'Perplexity yanıtları ve alıntıları için sayfaları dizinler',
  'Fetches a page live when a Perplexity user asks about it': 'Bir Perplexity kullanıcısı sorduğunda sayfayı anlık çeker',
  'Controls use of your content for Gemini training/grounding (does not affect Google Search)': 'İçeriğinizin Gemini eğitiminde/dayanak olarak kullanımını denetler (Google Aramayı etkilemez)',
  'Controls use of your content for Apple AI training': 'İçeriğinizin Apple yapay zekâ eğitiminde kullanımını denetler',
  'Open web crawl widely used as LLM training data': 'LLM eğitim verisi olarak yaygın kullanılan açık web taraması',
  'Collects content for ByteDance AI models': 'ByteDance yapay zekâ modelleri için içerik toplar',
  'Collects content to train Meta AI models': 'Meta yapay zekâ modellerini eğitmek için içerik toplar',
};

const VALUES_TR: Record<string, string> = {
  missing: 'eksik', MISSING: 'EKSİK', none: 'yok', '(none)': '(yok)', '(empty)': '(boş)', yes: 'evet', no: 'hayır', NO: 'HAYIR',
  present: 'var', found: 'bulundu', 'not found': 'bulunamadı', allowed: 'izinli', blocked: 'engelli', reachable: 'erişilebilir', unreachable: 'ulaşılamıyor',
  unknown: 'bilinmiyor', error: 'hata', 'no response': 'yanıt yok', 'missing alt': 'alt metni yok', 'no width/height': 'genişlik/yükseklik yok',
  'no link found': 'bağlantı bulunamadı', 'no published date': 'yayın tarihi yok', 'no modified date': 'güncelleme tarihi yok',
  'port 80 not reachable': '80. porta ulaşılamıyor',
  'does not resolve (ok, but visitors typing it get an error)': 'çözümlenmiyor (sorun değil, ama bunu yazan ziyaretçi hata alır)',
  'via CSP frame-ancestors': 'CSP frame-ancestors ile',
  'raw HTML vs Playwright-rendered DOM': 'ham HTML ile Playwright’ın oluşturduğu DOM karşılaştırması',
  'heuristic (Playwright not available)': 'sezgisel (Playwright yok)',
  'none (link your social/Wikipedia/Wikidata profiles)': 'yok (sosyal medya/Wikipedia/Wikidata profillerinize bağlantı verin)',
  'none (fine for non-article pages)': 'yok (makale olmayan sayfalar için sorun değil)',
  'Single-model estimate (Claude, no web search): indicative only, not a measurement of ChatGPT/Perplexity/Google AI.': 'Tek model tahmini (Claude, web araması yok): yalnızca gösterge niteliğinde; ChatGPT/Perplexity/Google yapay zekâsının ölçümü değildir.',
  'Single-model review (Claude); a judgment aid, not ground truth': 'Tek model incelemesi (Claude); karar yardımcısıdır, kesin doğru değildir',
  'no scripts on the page, so everything is static HTML': 'sayfada script yok, her şey statik HTML',
  'client-side app shell detected (empty mount point)': 'istemci tarafı uygulama kabuğu algılandı (boş bağlama noktası)',
  '"enable JavaScript" notice and very little server-rendered text': '“JavaScript’i etkinleştirin” uyarısı var, sunucuda oluşturulan metin çok az',
  'very little text but many scripts — likely rendered client-side': 'metin çok az ama çok sayıda script var, büyük olasılıkla istemcide oluşturuluyor',
  'substantial server-rendered text': 'sunucuda oluşturulan metin yeterli',
  'some server-rendered text; some content may still load via JS': 'sunucuda oluşturulan metin var; bazı içerik yine de JS ile yüklenebilir',
};

const ACCESS_TR: Record<string, string> = { ALLOWED: 'İZİNLİ', BLOCKED: 'ENGELLİ', PARTIAL: 'KISMİ' };

const VALUE_RULES: Rule[] = [
  [R('([✓✗]) (.+)'), (_, m, rest) => `${m} ${trValue(rest!)}`],
  [R('(\\d+) characters'), (_, n) => `${n} karakter`],
  [R('(\\d+)\\/(\\d+) headings are followed by a short declarative first sentence'), (_, a, b) => `${a}/${b} başlığın ardından kısa ve net bir ilk cümle geliyor`],
  [R('(\\d+) \\(avg ([\\d.]+) words; (\\d+) short, (\\d+) medium, (\\d+) long >120w\\)'), (_, n, a, s, m, l) => `${n} (ort. ${a} kelime; ${s} kısa, ${m} orta, ${l} uzun >120 kelime)`],
  [R('(\\d+), e\\.g\\. (.+)'), (_, n, x) => `${n}, örn. ${x}`],
  [R('(\\d+) rows, (has <th>|no <th>)(, has caption)?'), (_, n, th, cap) => `${n} satır, ${th === 'no <th>' ? '<th> yok' : '<th> var'}${cap ? ', başlık (caption) var' : ''}`],
  [R('found \\((\\d+) bytes\\)'), (_, n) => `bulundu (${n} bayt)`],
  [R('not found \\(HTTP (.+)\\)'), (_, s) => `bulunamadı (HTTP ${s})`],
  [R('HTTP (\\S+?)( \\(bot challenge page\\))?, (\\d+) bytes'), (_, s, c, n) => `HTTP ${s}${c ? ' (bot doğrulama sayfası)' : ''}, ${n} bayt`],
  [R('(.+) \\((\\d+) days left\\)'), (_, d, n) => `${d} (${n} gün kaldı)`],
  [R('(\\S+) \\(([\\d.]+) years\\)'), (_, d, n) => `${d} (${n} yıl)`],
  [R('(\\S+) \\((-?\\d+) days\\)'), (_, d, n) => `${d} (${n} gün)`],
  [R('(?:blocked|BLOCKED) by (.+)'), (_, r) => `engelli: ${r}`],
  [R('text: "(.*)"'), (_, t) => `metin: "${t === '(none)' ? '(yok)' : t}"`],
  [R('(.+) \\/ (no published date|[^/]+)'), (_, a, b) => (/no published date|no modified date/.test(`${a}${b}`) ? `${trValue(a!)} / ${trValue(b!)}` : MISS)],
  [R('(ALLOWED|BLOCKED|PARTIAL)(?: for (\\S+))?(.*?) — (.+?): (.+)'), (_, acc, p, mid, vendor, purpose) => {
    const pu = PURPOSE_TR[purpose!];
    if (!pu) return MISS;
    const m = mid!
      .replace(/ \(no rule → default allow\)/, ' (kural yok → varsayılan izin)')
      .replace(/ via \*\)/, ', * grubundan)')
      .replace(/; other paths disallowed: /, '; yasaklanan diğer yollar: ');
    return `${ACCESS_TR[acc!]}${p ? ` · yol: ${p}` : ''}${m} — ${vendor}: ${pu}`;
  }],
];

function trValue(v: string): string {
  const ex = VALUES_TR[v];
  if (ex) return ex;
  for (const [re, out] of VALUE_RULES) {
    const m = re.exec(v);
    if (!m) continue;
    const r = typeof out === 'string' ? out : out(...(m as unknown as string[]));
    if (r !== MISS) return r;
  }
  // Compound values built from known fragments, e.g. "Playwright note. reason; install ..."
  const note = /^(.+?)\. (Playwright is not installed|Playwright could not render the page: .+?); install Playwright \(pnpm add playwright && npx playwright install chromium\) for an exact comparison\.$/s.exec(v);
  if (note && VALUES_TR[note[1]!]) {
    const reason = note[2]!.startsWith('Playwright is not installed') ? 'Playwright kurulu değil' : `Playwright sayfayı oluşturamadı: ${note[2]!.slice('Playwright could not render the page: '.length)}`;
    return `${VALUES_TR[note[1]!]}. ${reason}; kesin karşılaştırma için Playwright kurun (pnpm add playwright && npx playwright install chromium).`;
  }
  return v;
}

function trLabel(l: string): string {
  const ex = LABELS_TR[l];
  if (ex) return ex;
  for (const [re, out] of LABEL_RULES) {
    const m = re.exec(l);
    if (m) return typeof out === 'string' ? out : out(...(m as unknown as string[]));
  }
  return l;
}

/** Translate one evidence item (label and value). English and unknown strings pass through unchanged. */
export function trEvidence<T extends EvidenceLike>(lang: Lang, e: T): T {
  if (lang !== 'tr') return e;
  return { ...e, label: trLabel(e.label), value: e.value === undefined ? e.value : trValue(e.value) };
}
