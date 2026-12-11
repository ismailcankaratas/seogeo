/** Counting semaphore with a FIFO queue and wait timeout. */
export function createQueue(max: number) {
  let running = 0;
  const waiters: Array<() => void> = [];
  return {
    get position() { return waiters.length; },
    /** Resolves to a release fn, or null on timeout. onWait fires with queue position if it must wait. */
    async acquire(timeoutMs: number, onWait?: (pos: number) => void): Promise<(() => void) | null> {
      const release = () => { running--; waiters.shift()?.(); };
      if (running < max) { running++; return release; }
      return new Promise((resolve) => {
        const go = () => { clearTimeout(timer); running++; resolve(release); };
        const timer = setTimeout(() => {
          const i = waiters.indexOf(go);
          if (i >= 0) waiters.splice(i, 1);
          resolve(null);
        }, timeoutMs);
        waiters.push(go);
        onWait?.(waiters.length);
      });
    },
  };
}

let shared: ReturnType<typeof createQueue> | null = null;
export const auditQueue = () => (shared ??= createQueue(Math.max(1, Number(process.env.MAX_CONCURRENT_AUDITS ?? 2))));
