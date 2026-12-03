import { dispatch } from '../app/command-bus.js';
import * as storage from './storage.js';

export async function performPersistedSave(
  rawState: Record<string, unknown>,
  onPrunedActivityLog: () => void
): Promise<void> {
  try {
    await storage.savePersistedState(rawState);
  } catch (err) {
    const e = err as { name?: string; code?: number };
    console.error('Failed to save state:', e);
    if (e.name === 'QuotaExceededError' || e.code === 22 || e.name === 'DataCloneError') {
      dispatch('ui:show-modal', {
        title: 'Penyimpanan Penuh',
        message: 'Memori perangkat penuh. Silakan export backup dan bersihkan data browser untuk melanjutkan.',
        isAlert: true
      }).catch(() => {});
      if (Array.isArray(rawState.activityLog) && rawState.activityLog.length > 50) {
        rawState.activityLog = rawState.activityLog.slice(-50);
        onPrunedActivityLog();
        try {
          await storage.savePersistedState(rawState);
        } catch (e2) {
          console.error('Emergency prune failed:', e2);
        }
      }
    }
  }
}

export async function hydratePersistedStore(
  defaults: Record<string, unknown>,
  replaceRawState: (next: Record<string, unknown>) => void,
  onExternalReload: () => void
): Promise<void> {
  try {
    const loaded = await storage.loadPersistedState();
    if (loaded !== null && loaded !== undefined) {
      const { hydrateAndValidateState } = await import('./store-migrate.js');
      const result = hydrateAndValidateState(loaded, defaults);
      if (result.quarantined && typeof storage.quarantineCorruptState === 'function') {
        await storage.quarantineCorruptState(loaded);
      }
      replaceRawState(result.state);
    }
  } catch (e) {
    console.error('Failed to load state, resetting to defaults:', e);
    storage.clearLegacyOnLoadError();
    replaceRawState({ ...defaults });
  }
  storage.initCrossTabSync(() => {
    storage
      .loadPersistedState()
      .then(async (fresh) => {
        if (!fresh) return;
        const { hydrateAndValidateState } = await import('./store-migrate.js');
        const result = hydrateAndValidateState(fresh, defaults);
        replaceRawState(result.state);
        onExternalReload();
      })
      .catch(() => {});
  });
}
