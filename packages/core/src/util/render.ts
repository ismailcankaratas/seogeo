import type { Device, RenderedPage } from '../types.js';
import { USER_AGENTS } from '../config.js';
import { fetchFollow } from './http.js';
import { isBlockedError, OPEN_NETWORK, type NetworkPolicy } from './netguard.js';

/** Limits for one guarded render (all subresources counted). */
export const RENDER_LIMITS = { maxRequests: 80, maxBytes: 30_000_000, requestTimeoutMs: 15_000 };

/** Resource types the audit never needs: aborted before they cost the target (or us) anything. */
export const RENDER_SKIP_TYPES = new Set(['image', 'media', 'font']);

const DROP_REQ = new Set(['host', 'connection', 'content-length', 'accept-encoding', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade', 'te', 'trailer']);
const DROP_RES = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'keep-alive', 'set-cookie']);

/**
 * With blockPrivate, Chromium never touches the network itself: every request is paused, fetched in Node
 * through the SSRF-safe dispatcher (redirects followed in Node, every hop re-validated) and fulfilled. Chromium's own resolver/proxy are disabled as a backstop.
 */
async function guardRoutes(context: any, policy: NetworkPolicy) {
  let requests = 0;
  let bytes = 0;
  await context.route('**/*', async (route: any) => {
    const req = route.request();
    const url: string = req.url();
    if (RENDER_SKIP_TYPES.has(req.resourceType())) return route.abort('blockedbyclient').catch(() => {});
    if (!/^https?:/i.test(url) || ++requests > RENDER_LIMITS.maxRequests || bytes >= RENDER_LIMITS.maxBytes) {
      return route.abort('blockedbyclient').catch(() => {});
    }
    // Open network (local CLI/MCP): Chromium fetches itself; only the type filter and the count cap apply.
    if (!policy.blockPrivate) return route.continue().catch(() => {});
    try {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries((await req.allHeaders()) as Record<string, string>)) {
        if (!k.startsWith(':') && !DROP_REQ.has(k.toLowerCase())) headers[k] = v;
      }
      const method: string = req.method();
      const body = method === 'GET' || method === 'HEAD' ? undefined : (req.postDataBuffer() ?? undefined);
      // Chromium does not follow fulfilled 3xx responses, so redirects are followed here (every hop validated).
      const { res } = await fetchFollow(url, { method, headers, body, signal: AbortSignal.timeout(RENDER_LIMITS.requestTimeoutMs) }, policy);
      const chunks: Buffer[] = [];
      if (res.body && method !== 'HEAD') {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.length;
          if (bytes > RENDER_LIMITS.maxBytes) { await reader.cancel().catch(() => {}); return route.abort('blockedbyclient').catch(() => {}); }
          chunks.push(Buffer.from(value));
        }
      }
      const outHeaders: Record<string, string> = {};
      res.headers.forEach((v, k) => { if (!DROP_RES.has(k)) outHeaders[k] = v; });
      const cookies = res.headers.getSetCookie?.() ?? [];
      if (cookies.length) outHeaders['set-cookie'] = cookies.join('\n');
      await route.fulfill({ status: res.status, headers: outHeaders, body: Buffer.concat(chunks) });
    } catch (e) {
      await route.abort(isBlockedError(e) ? 'blockedbyclient' : 'failed').catch(() => {});
    }
  });
  // WebSockets are not covered by route(): refuse them (the real server is never contacted).
  if (typeof context.routeWebSocket === 'function') {
    await context.routeWebSocket(/.*/, (ws: any) => { Promise.resolve(ws.close()).catch(() => {}); });
  }
}

/** Render with Playwright if (and only if) it is installed. Never throws. */
export async function renderWithPlaywright(url: string, device: Device, network: NetworkPolicy = OPEN_NETWORK): Promise<RenderedPage> {
  let pw: any;
  try {
    const name = 'playwright'; // variable specifier: keeps playwright truly optional
    pw = await import(name);
  } catch {
    return { ok: false, reason: 'Playwright is not installed', text: '', html: '' };
  }
  let browser: any;
  try {
    browser = await (pw.chromium ?? pw.default?.chromium).launch(network.blockPrivate ? {
      args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking', '--dns-prefetch-disable', '--disable-features=NetworkPrediction'],
      proxy: { server: 'http://127.0.0.1:9', bypass: '<-loopback>' },
    } : {});
    const context = await browser.newContext({
      userAgent: USER_AGENTS[device],
      viewport: device === 'mobile' ? { width: 390, height: 844 } : { width: 1366, height: 900 },
      ...(network.blockPrivate ? { serviceWorkers: 'block', acceptDownloads: false } : {}),
    });
    await guardRoutes(context, { ...network, budget: undefined }); // render subrequests have their own cap
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30_000 }).catch(async () => {
      await page.waitForTimeout(1500);
    });
    const text: string = await page.evaluate(() => (document.body as HTMLElement).innerText);
    const html: string = await page.content();
    return { ok: true, text, html };
  } catch (e) {
    return { ok: false, reason: `Playwright could not render the page: ${String((e as Error).message).split('\n')[0]}`, text: '', html: '' };
  } finally {
    await browser?.close().catch(() => {});
  }
}
