import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Report } from '@seogeo/core';

const DIR = process.env.SEOGEO_DATA_DIR ?? path.join(process.cwd(), '.data', 'reports');
const ID_RE = /^[a-z0-9]{6,16}$/;

export const isValidId = (id: string) => ID_RE.test(id);

export function newId(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(10);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export async function saveReport(report: Report): Promise<string> {
  const id = newId();
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, `${id}.json`), JSON.stringify(report), 'utf8');
  return id;
}

export async function loadReport(id: string): Promise<Report | null> {
  if (!isValidId(id)) return null;
  try {
    return JSON.parse(await readFile(path.join(DIR, `${id}.json`), 'utf8')) as Report;
  } catch {
    return null;
  }
}
