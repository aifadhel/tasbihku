import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { showModal } from './router-nav.js';
import { vibrationSupported } from './settings-shell.store.js';
import { syncThemeMetaColor } from './theme-customizer.js';

export function applyOledMode(isOled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement?.classList?.toggle('oled-mode', isOled);
  document.body?.classList?.toggle('oled-mode', isOled);
  syncThemeMetaColor();
}

export function syncVibrationSupport(): void {
  const supported = ports.media.isVibrationSupported();
  vibrationSupported.value = supported;
  if (!supported && state.vibrationEnabled) {
    state.vibrationEnabled = false;
    saveState();
  }
}

export function toggleOledMode(isChecked: boolean): void {
  state.oledMode = isChecked;
  saveState();
  applyOledMode(isChecked);
}

export function toggleSoundMode(isChecked: boolean): void {
  if (isChecked && ports.media.isSoundSystemFailed()) {
    state.soundEnabled = false;
    showModal(t('modal_audio_unavail_title'), t('modal_audio_unavail_msg'), null, true);
    return;
  }
  state.soundEnabled = isChecked;
  saveState();
  if (isChecked) {
    ports.media.playTapSound();
    ports.media.showSoundHint();
  } else if (typeof document !== 'undefined') {
    const hintEl = document.getElementById('sound-device-hint');
    if (hintEl) hintEl.style.display = 'none';
  }
}

export function toggleVibrationMode(isChecked: boolean): void {
  if (isChecked && !ports.media.isVibrationSupported()) {
    state.vibrationEnabled = false;
    showModal(t('modal_vib_unsupported_title'), t('modal_vib_unsupported_msg'), null, true);
    return;
  }
  state.vibrationEnabled = isChecked;
  saveState();
  if (isChecked) ports.media.vibrate([30, 50, 30]);
}

export function updateVibrationInterval(val: string | number): void {
  state.vibrationInterval = Number.parseInt(String(val), 10) || 0;
  saveState();
}

export function updateArabicFontSize(size: string | number, shouldSave = true): void {
  const num = Number.parseFloat(String(size));
  const safeNum = Number.isFinite(num) ? num : 2.5;
  state.arabicFontSize = safeNum;
  if (typeof document !== 'undefined') {
    document.documentElement?.style?.setProperty?.('--arabic-font-base', `${safeNum}rem`);
  }
  if (shouldSave) saveState();
}

export type ReminderKind = 'pagi' | 'petang';

export function toggleDzikirReminder(kind: ReminderKind, isChecked: boolean): void {
  const isPagi = kind === 'pagi';
  const enabledKey = isPagi ? 'pagiReminderEnabled' : 'petangReminderEnabled';

  const setOff = (): void => {
    state[enabledKey] = false;
    saveState();
  };

  if (!isChecked) {
    setOff();
    return;
  }

  dispatch('habits:request-notif', {
    onGranted: () => {
      state[enabledKey] = true;
      saveState();
    },
    onDenied: setOff
  }).catch(setOff);
}

export function updateDzikirReminderTime(kind: ReminderKind, timeVal: string): void {
  if (!timeVal) return;
  const key = kind === 'pagi' ? 'pagiReminderTime' : 'petangReminderTime';
  state[key] = timeVal;
  saveState();
}
