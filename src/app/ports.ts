import * as storage from '../shared/storage.js';
import * as system from '../shared/system.js';
import { showToast } from '../shared/toast.js';

interface StoragePort {
  loadPersistedState: () => Promise<Record<string, unknown> | null>;
  savePersistedState: (rawState: Record<string, unknown>) => Promise<void>;
  readBootPrefs: () => Record<string, unknown> | null;
  writeBootPrefs: (rawState: Record<string, unknown>) => boolean;
  clearLegacyOnLoadError: () => void;
  initCrossTabSync: (onExternalUpdate: () => void) => void;
  getRoutineCollapsed: (section: string) => boolean;
  setRoutineCollapsed: (section: string, collapsed: boolean) => void;
}

interface MediaPort {
  playTapSound: () => void;
  vibrate: (pattern?: number | number[]) => void;
  initAudioUnlock: () => void;
  triggerMilestoneFeedback: (count: number, targetLimit?: number) => void;
  applyVibrationCapability: () => void;
  showSoundHint: () => void;
  isVibrationSupported: () => boolean;
  isSoundSystemFailed: () => boolean;
}

interface SystemPort {
  initServiceWorker: () => void;
  captureInstallPrompt: () => void;
  initInstallPrompt: () => void;
  initWakeLockVisibility: () => void;
  toggleWakeLock: (isChecked: boolean) => void;
  requestWakeLock: () => Promise<void>;
  releaseWakeLock: () => void;
  setManualUpdateCheck: (active: boolean) => void;
  isAppInstalled: () => boolean;
  getDeferredInstallPrompt: () => system.BeforeInstallPromptEvent | null;
  clearDeferredInstallPrompt: () => void;
  dismissInstallBanner: () => void;
}

interface NotifyPort {
  toast: (
    message: string,
    actionText?: string | null,
    onAction?: (() => void) | null,
    duration?: number
  ) => Promise<void>;
}

interface AppPorts {
  storage: StoragePort;
  media: MediaPort;
  system: SystemPort;
  notify: NotifyPort;
}

type MediaModule = typeof import('../shared/media.js');
let mediaMod: MediaModule | null = null;
let mediaModPromise: Promise<MediaModule> | null = null;

const loadMedia = (): Promise<MediaModule> => {
  if (mediaMod) return Promise.resolve(mediaMod);
  if (!mediaModPromise) {
    mediaModPromise = import('../shared/media.js').then((m) => {
      mediaMod = m;
      return m;
    });
  }
  return mediaModPromise;
};

const callMedia = (fn: (m: MediaModule) => void): void => {
  if (mediaMod) fn(mediaMod);
  else void loadMedia().then(fn);
};

const defaultPorts: AppPorts = {
  storage: {
    loadPersistedState: () => storage.loadPersistedState(),
    savePersistedState: (rawState) => storage.savePersistedState(rawState),
    readBootPrefs: () => storage.readBootPrefs(),
    writeBootPrefs: (rawState) => storage.writeBootPrefs(rawState),
    clearLegacyOnLoadError: () => storage.clearLegacyOnLoadError(),
    initCrossTabSync: (onExternalUpdate) => storage.initCrossTabSync(onExternalUpdate),
    getRoutineCollapsed: (section) => storage.getRoutineCollapsed(section),
    setRoutineCollapsed: (section, collapsed) => storage.setRoutineCollapsed(section, collapsed)
  },
  media: {
    playTapSound: () => callMedia((m) => m.playTapSound()),
    vibrate: (pattern?: number | number[]) => callMedia((m) => m.vibrate(pattern)),
    initAudioUnlock: () => callMedia((m) => m.initAudioUnlock()),
    triggerMilestoneFeedback: (count, targetLimit = 0) =>
      callMedia((m) => m.triggerMilestoneFeedback(count, targetLimit)),
    applyVibrationCapability: () => callMedia((m) => m.applyVibrationCapability()),
    showSoundHint: () => callMedia((m) => m.showSoundHint()),
    isVibrationSupported: () =>
      mediaMod ? mediaMod.isVibrationSupported() : typeof navigator !== 'undefined' && 'vibrate' in navigator,
    isSoundSystemFailed: () => (mediaMod ? mediaMod.isSoundSystemFailed() : false)
  },
  system: {
    initServiceWorker: () => system.initServiceWorker(),
    captureInstallPrompt: () => system.captureInstallPrompt(),
    initInstallPrompt: () => system.initInstallPrompt(),
    initWakeLockVisibility: () => system.initWakeLockVisibility(),
    toggleWakeLock: (isChecked) => system.toggleWakeLock(isChecked),
    requestWakeLock: () => system.requestWakeLock(),
    releaseWakeLock: () => system.releaseWakeLock(),
    setManualUpdateCheck: (active) => system.setManualUpdateCheck(active),
    isAppInstalled: () => system.isAppInstalled(),
    getDeferredInstallPrompt: () => system.getDeferredInstallPrompt(),
    clearDeferredInstallPrompt: () => system.clearDeferredInstallPrompt(),
    dismissInstallBanner: () => system.dismissInstallBanner()
  },
  notify: {
    toast: (message, actionText, onAction, duration) => {
      if (duration !== undefined) showToast(message, actionText ?? null, onAction ?? null, duration);
      else if (actionText !== undefined || onAction !== undefined) {
        showToast(message, actionText ?? null, onAction ?? null);
      } else showToast(message);
      return Promise.resolve();
    }
  }
};

export const ports: AppPorts = {
  storage: { ...defaultPorts.storage },
  media: { ...defaultPorts.media },
  system: { ...defaultPorts.system },
  notify: { ...defaultPorts.notify }
};
