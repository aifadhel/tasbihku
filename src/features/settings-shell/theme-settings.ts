import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { showModal } from './router-nav.js';
import { vibrationSupported } from './settings-shell.store.js';

export function syncThemeMetaColor(): void {
  if (typeof document === 'undefined') return;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!metaTheme) return;
  if (document.documentElement?.classList?.contains('oled-mode') || document.body?.classList?.contains('oled-mode')) {
    metaTheme.setAttribute('content', '#000000');
    return;
  }
  const sourceEl = document.documentElement ?? document.body;
  const computed =
    typeof getComputedStyle === 'function' && sourceEl ? getComputedStyle(sourceEl).backgroundColor.trim() : '';
  const valid = computed && computed !== 'rgba(0, 0, 0, 0)' && computed !== 'transparent';
  metaTheme.setAttribute('content', valid ? computed : '#0e1b15');
}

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

let customizerApplied = false;

export const CUSTOMIZER_PRESET_SPECS = [
  { id: 'emerald', key: 'customizer_preset_emerald', swatch: 'oklch(0.84 0.08 158)' },
  { id: 'gold', key: 'customizer_preset_gold', swatch: 'oklch(0.84 0.09 78)' },
  { id: 'ocean', key: 'customizer_preset_ocean', swatch: 'oklch(0.84 0.09 205)' },
  { id: 'compact', key: 'customizer_preset_compact', swatch: 'oklch(0.84 0.07 158)' }
] as const;

export const CUSTOMIZER_URL_PARAMS = ['hue', 'chroma', 'radius', 'density', 'fontScale', 'motionScale'] as const;

export const hasUrlTokenOverrides = (search: string): boolean => {
  const params = new URLSearchParams(search);
  return CUSTOMIZER_URL_PARAMS.some((k) => {
    const raw = params.get(k);
    return raw !== null && raw !== '' && Number.isFinite(Number(raw));
  });
};

export function findMatchingPreset(
  tokens: Record<string, number>,
  presets: Record<string, Record<string, number | undefined>>,
  defaults: Record<string, number>
): string | undefined {
  const keys = Object.keys(defaults);
  return Object.entries(presets).find(([, p]) =>
    keys.every((k) => Math.abs((tokens[k] ?? defaults[k] ?? 0) - (p[k] ?? defaults[k] ?? 0)) < 1e-6)
  )?.[0];
}

export function downloadPresetJson(payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tasbihku-theme-preset.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function readPresetImportFile(e: Event, onText: (raw: string) => void): void {
  const input = e.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (file) void file.text().then(onText);
}

export function hydrateThemeOverrides(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const search = window.location?.search ?? '';
  const safeMode =
    document.documentElement?.dataset?.safeMode === '1' || new URLSearchParams(search).get('safe') === '1';
  if (safeMode) return;
  const hasUrlOverride = hasUrlTokenOverrides(search);
  if (!state.themeProfile && !hasUrlOverride) {
    if (customizerApplied) {
      customizerApplied = false;
      void import('../../shared/customizer.js').then((m) => {
        m.applyCustomizerToDocument(m.DEFAULT_CUSTOMIZER, '', true);
        syncThemeMetaColor();
      });
    }
    return;
  }
  customizerApplied = true;
  void import('../../shared/customizer.js').then((m) => {
    const effective = m.resolveEffectiveTokens({
      preset: state.themeProfile?.preset,
      user: state.themeProfile?.tokens,
      urlSearch: search,
      safeMode: false
    });
    m.applyCustomizerToDocument(effective, state.themeProfile?.customCss ?? '', false);
    syncThemeMetaColor();
  });
}
