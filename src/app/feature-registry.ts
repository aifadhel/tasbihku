import { hasCommand, setLazyCommandLoader } from './command-bus.js';
import type { FeatureLoadResult, FeatureManifest } from './define-feature.js';

const manifests = new Map<string, FeatureManifest>();
const loadedFeatures = new Set<string>();
const preloadedFeatures = new Set<string>();
const inFlightLoads = new Map<string, Promise<FeatureLoadResult>>();
const commandToFeature = new Map<string, string>();
let preloadListenerBound = false;

const discoveredContracts = import.meta.glob<{ featureManifest?: FeatureManifest }>(
  '../features/*/*.contract.{js,ts}',
  { eager: true }
);

export function registerFeature(manifest: FeatureManifest): void {
  if (!manifest?.id) throw new Error('Feature manifest requires an id');
  manifests.set(manifest.id, manifest);
  if (Array.isArray(manifest.cmds)) {
    for (const cmd of manifest.cmds) commandToFeature.set(cmd, manifest.id);
  }
}

export function discoverFeatures(): void {
  for (const mod of Object.values(discoveredContracts)) {
    if (mod?.featureManifest && mod.featureManifest.enabled !== false) registerFeature(mod.featureManifest);
  }
}

export async function loadFeature(featureId: string): Promise<FeatureLoadResult> {
  if (loadedFeatures.has(featureId)) return { ok: true, id: featureId };
  const existing = inFlightLoads.get(featureId);
  if (existing) return existing;

  const manifest = manifests.get(featureId);
  if (!manifest || typeof manifest.load !== 'function') {
    return { ok: false, id: featureId, error: new Error(`Missing manifest or loader for ${featureId}`) };
  }

  const runLoad = async (): Promise<FeatureLoadResult> => {
    try {
      const mod = await manifest.load();
      if (mod && typeof mod.initFeature === 'function') await mod.initFeature();
      loadedFeatures.add(featureId);
      return { ok: true, id: featureId };
    } catch (firstErr) {
      try {
        const modRetry = await manifest.load();
        if (modRetry && typeof modRetry.initFeature === 'function') await modRetry.initFeature();
        loadedFeatures.add(featureId);
        return { ok: true, id: featureId };
      } catch (retryErr) {
        console.error(`Feature load failed (${featureId}):`, retryErr || firstErr);
        return { ok: false, id: featureId, error: retryErr || firstErr };
      }
    } finally {
      inFlightLoads.delete(featureId);
    }
  };

  const promise = runLoad();
  inFlightLoads.set(featureId, promise);
  return promise;
}

export async function loadBootFeatures(): Promise<FeatureLoadResult[]> {
  const bootList = Array.from(manifests.values())
    .filter((m) => m.enabled !== false && m.boot === true)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
  return Promise.all(bootList.map((m) => loadFeature(m.id)));
}

export function preloadFeature(featureId: string): void {
  if (loadedFeatures.has(featureId) || preloadedFeatures.has(featureId)) return;
  const manifest = manifests.get(featureId);
  if (!manifest || manifest.enabled === false) return;
  preloadedFeatures.add(featureId);
  if (typeof manifest.preload === 'function') void manifest.preload().catch(() => {});
}

export function scheduleIdlePreloads(): void {
  const targets = Array.from(manifests.values()).filter(
    (m) => m.enabled !== false && !m.boot && typeof m.preload === 'function'
  );
  if (targets.length === 0) return;
  const run = (): void => {
    for (const m of targets) preloadFeature(m.id);
  };
  const win =
    typeof window !== 'undefined' ? (window as Window & { requestIdleCallback?: (cb: () => void) => void }) : null;
  if (win && typeof win.requestIdleCallback === 'function') win.requestIdleCallback(run);
  else setTimeout(run, 1500);
}

export async function ensureCommandLoaded(cmdId: string): Promise<boolean> {
  if (hasCommand(cmdId)) return true;
  const featureId = commandToFeature.get(cmdId);
  if (!featureId) return false;
  const result = await loadFeature(featureId);
  return result.ok;
}

export function initFeatureRegistry(): void {
  discoverFeatures();
  setLazyCommandLoader(ensureCommandLoaded);
  if (!preloadListenerBound && typeof window !== 'undefined') {
    preloadListenerBound = true;
    window.addEventListener('vite:preloadError', (event) => {
      event.preventDefault();
      console.warn('Chunk preload error recovered; reload if offline cache updated.');
    });
  }
}
