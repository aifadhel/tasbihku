function parseVersionParts(raw: unknown): [number, number, number] | null {
  const m = String(raw || '').match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** Compare two semantic version strings (e.g. '1.16.2' vs 'tasbihku-v1.16.1'). */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersionParts(a);
  const pb = parseVersionParts(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

/** Find the highest cached tasbihku-vX.Y.Z version newer than currentVersion. */
export async function findNewerCachedVersion(currentVersion: string): Promise<string> {
  if (typeof caches === 'undefined' || typeof caches.keys !== 'function') return '';
  try {
    const keys = await caches.keys();
    let best = '';
    for (const key of keys) {
      const m = String(key).match(/^tasbihku-v(\d+\.\d+\.\d+)$/);
      const candidate = m?.[1];
      if (
        candidate &&
        compareVersions(candidate, currentVersion) > 0 &&
        (!best || compareVersions(candidate, best) > 0)
      ) {
        best = candidate;
      }
    }
    return best;
  } catch (_) {
    return '';
  }
}

export interface WorkerLike {
  state?: string;
  postMessage?: (message: unknown, transfer?: Transferable[]) => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

/** Query a service worker instance for its CACHE_NAME version via MessageChannel. */
export function queryWorkerVersion(worker: WorkerLike | null | undefined): Promise<string> {
  if (!worker || typeof worker.postMessage !== 'function' || typeof MessageChannel === 'undefined') {
    return Promise.resolve('');
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = (val: string): void => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = setTimeout(() => done(''), 350);
    try {
      const ch = new MessageChannel();
      ch.port1.onmessage = (e: MessageEvent) => {
        clearTimeout(timer);
        const data = e.data as { cacheName?: string } | null | undefined;
        const m = String(data?.cacheName || '').match(/(\d+\.\d+\.\d+)/);
        done(m?.[1] ?? '');
      };
      worker.postMessage?.({ type: 'GET_VERSION' }, [ch.port2]);
    } catch (_) {
      clearTimeout(timer);
      done('');
    }
  });
}

/** Wait for an installing service worker to reach installed/activated or fail as redundant. */
export function waitForWorkerInstall(worker: WorkerLike | null | undefined): Promise<boolean> {
  if (!worker) return Promise.resolve(false);
  if (worker.state === 'installed' || worker.state === 'activated') return Promise.resolve(true);
  if (worker.state === 'redundant') return Promise.resolve(false);
  return new Promise((resolve) => {
    const cleanup = (): void => {
      clearTimeout(timer);
      worker.removeEventListener?.('statechange', onState);
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve(false);
    }, 15000);
    const onState = (): void => {
      if (worker.state === 'installed' || worker.state === 'activated') {
        cleanup();
        resolve(true);
      } else if (worker.state === 'redundant') {
        cleanup();
        resolve(false);
      }
    };
    worker.addEventListener?.('statechange', onState);
  });
}

/** Resolve the newest detected version from Cache Storage or a ServiceWorker instance. */
export async function resolveUpdateVersion(
  currentVersion: string,
  worker: WorkerLike | null | undefined
): Promise<string> {
  const cached = await findNewerCachedVersion(currentVersion);
  if (cached) return cached;
  const workerVer = await queryWorkerVersion(worker);
  return workerVer && compareVersions(workerVer, currentVersion) > 0 ? workerVer : '';
}
