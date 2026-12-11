import type { Check } from '../types.js';
import { check as seo_canonical } from './seo/canonical.js';
import { check as seo_charset } from './seo/charset.js';
import { check as seo_content_length } from './seo/content-length.js';
import { check as seo_headings } from './seo/headings.js';
import { check as seo_hreflang } from './seo/hreflang.js';
import { check as seo_iframes } from './seo/iframes.js';
import { check as seo_images_alt } from './seo/images-alt.js';
import { check as seo_images_dimensions } from './seo/images-dimensions.js';
import { check as seo_images_lazy } from './seo/images-lazy.js';
import { check as seo_keywords } from './seo/keywords.js';
import { check as seo_lang } from './seo/lang.js';
import { check as seo_links_blank } from './seo/links-blank.js';
import { check as seo_links_empty } from './seo/links-empty.js';
import { check as seo_links_external } from './seo/links-external.js';
import { check as seo_links_summary } from './seo/links-summary.js';
import { check as seo_meta_description } from './seo/meta-description.js';
import { check as seo_meta_robots } from './seo/meta-robots.js';
import { check as seo_meta_title } from './seo/meta-title.js';
import { check as seo_social_tags } from './seo/social-tags.js';
import { check as seo_structured_data } from './seo/structured-data.js';
import { check as seo_tables } from './seo/tables.js';
import { check as seo_viewport } from './seo/viewport.js';
import { check as tech_cache_headers } from './tech/cache-headers.js';
import { check as tech_compression } from './tech/compression.js';
import { check as tech_dns_records } from './tech/dns-records.js';
import { check as tech_domain_age } from './tech/domain-age.js';
import { check as tech_favicon } from './tech/favicon.js';
import { check as tech_googlebot_access } from './tech/googlebot-access.js';
import { check as tech_https_ssl } from './tech/https-ssl.js';
import { check as tech_not_found_page } from './tech/not-found-page.js';
import { check as tech_page_size } from './tech/page-size.js';
import { check as tech_redirects } from './tech/redirects.js';
import { check as tech_robots_txt } from './tech/robots-txt.js';
import { check as tech_security_headers } from './tech/security-headers.js';
import { check as tech_server_timing } from './tech/server-timing.js';
import { check as tech_sitemap } from './tech/sitemap.js';
import { check as perf_pagespeed } from './perf/pagespeed.js';
import { check as geo_ai_bot_http } from './geo/ai-bot-http.js';
import { check as geo_ai_crawlers } from './geo/ai-crawlers.js';
import { check as geo_ai_eye_view } from './geo/ai-eye-view.js';
import { check as geo_ai_visibility } from './geo/ai-visibility.js';
import { check as geo_citability } from './geo/citability.js';
import { check as geo_entity_clarity } from './geo/entity-clarity.js';
import { check as geo_llm_quality } from './geo/llm-quality.js';
import { check as geo_llms_txt } from './geo/llms-txt.js';

/**
 * Every check, in display order. To add a check: create the file in checks/<group>/ and add it here.
 */
export const ALL_CHECKS: Check[] = [
  seo_canonical,
  seo_charset,
  seo_content_length,
  seo_headings,
  seo_hreflang,
  seo_iframes,
  seo_images_alt,
  seo_images_dimensions,
  seo_images_lazy,
  seo_keywords,
  seo_lang,
  seo_links_blank,
  seo_links_empty,
  seo_links_external,
  seo_links_summary,
  seo_meta_description,
  seo_meta_robots,
  seo_meta_title,
  seo_social_tags,
  seo_structured_data,
  seo_tables,
  seo_viewport,
  tech_cache_headers,
  tech_compression,
  tech_dns_records,
  tech_domain_age,
  tech_favicon,
  tech_googlebot_access,
  tech_https_ssl,
  tech_not_found_page,
  tech_page_size,
  tech_redirects,
  tech_robots_txt,
  tech_security_headers,
  tech_server_timing,
  tech_sitemap,
  perf_pagespeed,
  geo_ai_bot_http,
  geo_ai_crawlers,
  geo_ai_eye_view,
  geo_ai_visibility,
  geo_citability,
  geo_entity_clarity,
  geo_llm_quality,
  geo_llms_txt,
];
