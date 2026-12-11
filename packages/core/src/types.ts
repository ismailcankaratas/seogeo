import type { CheerioAPI } from 'cheerio';

export type Group = 'seo' | 'geo' | 'tech' | 'perf';
export type Status = 'pass' | 'warn' | 'fail' | 'info';
export type Device = 'mobile' | 'desktop';

/** One concrete piece of proof behind a finding (a URL, a heading, a blocked bot...). */
export interface EvidenceItem {
  label: string;
  value?: string;
}

export interface CheckResult {
  status: Status;
  /** 0-100. Ignored for `info` results. */
  score: number;
  summary: string;
  evidence: EvidenceItem[];
  fix?: string;
  /** Very short phrase used in the shareable one-liner, e.g. "GPTBot blocked". */
  headline?: string;
  /** Machine-readable extras for specific consumers (CLI blocks, JSON output). */
  data?: unknown;
}

export interface Check {
  id: string;
  group: Group;
  title: string;
  /** Relative weight inside its score (default 1). */
  weight?: number;
  run(ctx: Context): Promise<CheckResult>;
}

export interface FinishedCheck extends CheckResult {
  id: string;
  group: Group;
  title: string;
  weight: number;
  durationMs: number;
}

export interface Hop {
  url: string;
  status: number;
  location?: string;
}

export interface Timings {
  dnsMs: number | null;
  connectMs: number | null;
  ttfbMs: number;
  totalMs: number;
}

export interface TlsInfo {
  authorized: boolean;
  authError?: string;
  hostMatches: boolean;
  protocol: string | null;
  issuer: string | null;
  subject: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysLeft: number | null;
  altNames: string[];
}

export interface DnsInfo {
  A: string[];
  AAAA: string[];
  CNAME: string[];
  MX: string[];
  NS: string[];
  TXT: string[];
  CAA: string[];
}

export interface HttpResult {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  text: string;
  finalUrl: string;
  ms: number;
  error?: string;
  /** Set when the request was refused by the private-network guard. */
  blocked?: boolean;
}

export interface RenderedPage {
  ok: boolean;
  reason?: string;
  text: string;
  html: string;
}

export interface SitemapInfo {
  url: string | null;
  declaredInRobots: boolean;
  status: number | null;
  kind: 'urlset' | 'index' | 'unknown' | null;
  urlCount: number;
  sample: string[];
}

export interface Context {
  inputUrl: string;
  /** Final URL after redirects. */
  url: URL;
  device: Device;
  userAgent: string;
  redirectChain: Hop[];
  status: number;
  headers: Record<string, string>;
  timings: Timings;
  html: string;
  /** Parsed DOM. Do NOT mutate. */
  $: CheerioAPI;
  /** Visible text of the raw HTML (what non-JS crawlers see). */
  rawText: string;
  robots: { url: string; status: number | null; text: string | null };
  sitemap: SitemapInfo;
  tls: TlsInfo | null;
  dns: DnsInfo;
  env: Record<string, string | undefined>;
  /** Outbound network policy every fetch/render of this audit obeys. */
  network: import('./util/netguard.js').NetworkPolicy;
  /** Fetch anything else (never throws). */
  get(url: string, opts?: { ua?: string; method?: string; timeoutMs?: number; follow?: boolean; headers?: Record<string, string> }): Promise<HttpResult>;
  /** Render with Playwright if installed (memoized). */
  rendered(): Promise<RenderedPage>;
}
