import { get as idbGet, set as idbSet } from 'idb-keyval';
import { notifyCrossTabSync } from './storage-sync.js';

export { getRoutineCollapsed, initCrossTabSync, SYNC_CHANNEL_NAME, setRoutineCollapsed } from './storage-sync.js';

export const BOOT_PREFS_KEY = 'tasbihKuBootPrefs';
export const IDB_STATE_KEY = 'tasbihKuState';
export const LEGACY_STORAGE_KEY = 'tasbihKuState';
export const CORRUPT_BACKUP_KEY = 'tasbihKuCorruptBackup';
export const MAX_LOCAL_BYTES = 1024;

export const BOOT_PREF_KEYS = [
  'language',
  'oledMode',
  'appMode',
  'dashboardMode',
  'arabicFontSize',
  'soundEnabled',
  'vibrationEnabled',
  'vibrationInterval',
  'keepScreenOn',
  'userName'
] as const;

export function extractBootPrefs(rawState: Record<string, unknown>): Record<string, unknown> {
  const prefs: Record<string, unknown> = {};
  for (const key of BOOT_PREF_KEYS) {
    if (rawState[key] !== undefined) {
      prefs[key] = rawState[key];
    }
  }
  return prefs;
}

export function readBootPrefs(): Record<string, unknown> | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BOOT_PREFS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function writeBootPrefs(rawState: Record<string, unknown>): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const payload = JSON.stringify(extractBootPrefs(rawState));
    if (payload.length > MAX_LOCAL_BYTES) {
      console.warn(`Boot prefs exceeded ${MAX_LOCAL_BYTES}B (${payload.length}B); skipped localStorage write.`);
      return false;
    }
    localStorage.setItem(BOOT_PREFS_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export async function loadPersistedState(): Promise<Record<string, unknown> | null> {
  let loaded: unknown = null;
  try {
    loaded = await idbGet(IDB_STATE_KEY);
  } catch {
    loaded = null;
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const legacyStr = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!loaded && legacyStr) {
        loaded = JSON.parse(legacyStr);
        if (loaded && typeof loaded === 'object') {
          await idbSet(IDB_STATE_KEY, loaded).catch(() => {});
          writeBootPrefs(loaded as Record<string, unknown>);
        }
      }
      if (legacyStr !== null) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      localStorage.removeItem('tasbihku_last_broadcast_id');
    } catch {
      // Ignore malformed legacy localStorage entries
    }
  }

  if (!loaded) {
    loaded = readBootPrefs();
  }
  return (loaded as Record<string, unknown> | null) ?? null;
}

export async function savePersistedState(rawState: Record<string, unknown>): Promise<void> {
  const dataStr = JSON.stringify(rawState);
  writeBootPrefs(rawState);
  await idbSet(IDB_STATE_KEY, JSON.parse(dataStr));
  notifyCrossTabSync();
}

export async function quarantineCorruptState(payload: unknown): Promise<void> {
  try {
    await idbSet(CORRUPT_BACKUP_KEY, {
      quarantinedAt: Date.now(),
      payload
    });
  } catch {
    // Ignore quarantine storage write errors
  }
}

export async function readQuarantinedState(): Promise<unknown> {
  try {
    return (await idbGet(CORRUPT_BACKUP_KEY)) ?? null;
  } catch {
    return null;
  }
}

export function clearLegacyOnLoadError(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(BOOT_PREFS_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}
