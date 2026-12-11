import type { Device, RenderedPage } from '../types.js';
import { USER_AGENTS } from '../config.js';

/** Render with Playwright if (and only if) it is installed. Never throws. */
export async function renderWithPlaywright(url: string, device: Device): Promise<RenderedPage> {
  let pw: any;
  try {
    const name = 'playwright'; // variable specifier: keeps playwright truly optional
    pw = await import(name);
  } catch {
    return { ok: false, reason: 'Playwright is not installed', text: '', html: '' };
  }
  let browser: any;
  try {
    browser = await (pw.chromium ?? pw.default?.chromium).launch();
    const context = await browser.newContext({
      userAgent: USER_AGENTS[device],
      viewport: device === 'mobile' ? { width: 390, height: 844 } : { width: 1366, height: 900 },
    });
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
