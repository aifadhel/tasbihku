import { computed, signal } from '@preact/signals';
import { APP_VERSION } from '../../app/version.js';
import { stateSignals } from '../../shared/store.js';

export type ModalCallback = (() => void | Promise<void>) | null;

export interface ShellModalState {
  open: boolean;
  title: string;
  message: string;
  isAlert: boolean;
  onYes: ModalCallback;
  onNo: (() => void) | null;
}

export type UpdaterTone = 'idle' | 'ready' | 'error';

export interface UpdaterUIState {
  checking: boolean;
  statusText: string;
  tone: UpdaterTone;
  hasUpdate: boolean;
  ariaLabel: string;
  versionText: string;
}

export interface InstallUIState {
  bannerVisible: boolean;
  rowVisible: boolean;
}

export const modalState = signal<ShellModalState>({
  open: false,
  title: '',
  message: '',
  isAlert: false,
  onYes: null,
  onNo: null
});

export const updaterState = signal<UpdaterUIState>({
  checking: false,
  statusText: '',
  tone: 'idle',
  hasUpdate: false,
  ariaLabel: '',
  versionText: `tasbihku-v${APP_VERSION}`
});

export const installState = signal<InstallUIState>({
  bannerVisible: false,
  rowVisible: true
});

export const vibrationSupported = signal<boolean>(true);

export const arabicSliderPct = computed<string>(() => {
  const num = Number(stateSignals.arabicFontSize.value);
  if (!Number.isFinite(num)) return '33.3%';
  const pct = Math.max(0, Math.min(100, ((num - 1.5) / 3) * 100));
  return `${pct.toFixed(1)}%`;
});

export function resetSettingsStore(): void {
  modalState.value = { open: false, title: '', message: '', isAlert: false, onYes: null, onNo: null };
  updaterState.value = {
    checking: false,
    statusText: '',
    tone: 'idle',
    hasUpdate: false,
    ariaLabel: '',
    versionText: `tasbihku-v${APP_VERSION}`
  };
  installState.value = { bannerVisible: false, rowVisible: true };
  vibrationSupported.value = true;
}
