import path from 'node:path';

/** Root for persisted data (reports, cache index, rate-limit). `/data` in production (Railway volume). */
export const dataDir = () =>
  process.env.DATA_DIR ?? process.env.SEOGEO_DATA_DIR ?? (process.env.NODE_ENV === 'production' ? '/data' : path.join(process.cwd(), '.data'));
