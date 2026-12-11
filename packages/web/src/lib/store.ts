import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Report } from '@seogeo/core';
import { dataDir } from './datadir';

const dir = () => path.join(dataDir(), 'reports');
const ID_RE = /^[a-z0-9]{6,16}$/;
export const CACHE_TTL_MS = 60 * 60 * 1000;

export const isValidId = (id: string) => ID_RE.test(id);

export function newId(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(10);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Normalized URL + device: same page, same device -> same key. */
export function cacheKey(url: string, device: string): string {
  let n = url;
  try {
    const u = new URL(url);
    u.hash = '';
    u.hostname = u.hostname.toLowerCase();
    if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, '');
    n = u.toString();
  } catch { /* keep raw */ }
  return `${device}|${n}`;
}

type Index = Record<string, { id: string; ts: number }>;
let index: Index | null = null;
const indexFile = () => path.join(dataDir(), 'cache-index.json');

async function loadIndex(): Promise<Index> {
  if (index) return index;
  try { index = JSON.parse(await readFile(indexFile(), 'utf8')) as Index; } catch { index = {}; }
  return index;
}

export async function saveReport(report: Report, key?: string): Promise<string> {
  const id = newId();
  await mkdir(dir(), { recursive: true });
  await writeFile(path.join(dir(), `${id}.json`), JSON.stringify(report), 'utf8');
  if (key) {
    const idx = await loadIndex();
    const now = Date.now();
    for (const k of Object.keys(idx)) if (now - idx[k]!.ts > CACHE_TTL_MS) delete idx[k];
    idx[key] = { id, ts: now };
    const tmp = `${indexFile()}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(idx), 'utf8');
    await rename(tmp, indexFile());
  }
  return id;
}

/** Report id audited within the last hour for this key, if still on disk. */
export async function findCached(key: string, now = Date.now()): Promise<{ id: string; report: Report } | null> {
  const hit = (await loadIndex())[key];
  if (!hit || now - hit.ts > CACHE_TTL_MS) return null;
  const report = await loadReport(hit.id);
  return report ? { id: hit.id, report } : null;
}

export async function loadReport(id: string): Promise<Report | null> {
  if (!isValidId(id)) return null;
  try {
    return JSON.parse(await readFile(path.join(dir(), `${id}.json`), 'utf8')) as Report;
  } catch {
    return null;
  }
}
