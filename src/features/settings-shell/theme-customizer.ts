import {
  type AppThemeMode,
  getModeThemeProfile,
  hasUrlTokenOverrides,
  type ModeThemeProfile
} from '../../shared/customizer-presets.js';
import { state } from '../../shared/store.js';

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
  const fallback = document.documentElement?.dataset?.appMode === 'habit' ? '#09131a' : '#0a140e';
  metaTheme.setAttribute('content', valid ? computed : fallback);
}

const INLINE_SEED_PROPS = [
  '--seed-hue',
  '--seed-chroma',
  '--radius-base',
  '--density',
  '--font-scale',
  '--motion-scale'
] as const;

let customizerApplied = false;
let hydrationSeq = 0;

export function syncAppModeDataset(mode: AppThemeMode = 'tasbih'): void {
  if (typeof document === 'undefined' || !document.documentElement?.dataset) return;
  document.documentElement.dataset.appMode = mode;
}

function clearInlineTokenStyles(): void {
  const style = document.documentElement?.style;
  if (!style?.removeProperty) return;
  for (const prop of INLINE_SEED_PROPS) style.removeProperty(prop);
}

export function isSafeModeActive(search = ''): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement?.dataset?.safeMode === '1' || new URLSearchParams(search).get('safe') === '1';
}

export function hydrateThemeOverrides(targetMode?: AppThemeMode, overrideProfile?: ModeThemeProfile | null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const search = window.location?.search ?? '';
  if (isSafeModeActive(search)) return;

  const mode: AppThemeMode = targetMode ?? (state.appMode === 'habit' ? 'habit' : 'tasbih');
  syncAppModeDataset(mode);

  const modeProfile = overrideProfile === undefined ? getModeThemeProfile(state.themeProfile, mode) : overrideProfile;
  const hasUrlOverride = hasUrlTokenOverrides(search);
  const seq = ++hydrationSeq;

  if (!modeProfile && !hasUrlOverride) {
    if (customizerApplied) {
      customizerApplied = false;
      clearInlineTokenStyles();
      void import('../../shared/customizer.js').then((m) => {
        if (seq !== hydrationSeq) return;
        m.clearCustomizerOverrides();
        syncThemeMetaColor();
      });
    } else {
      syncThemeMetaColor();
    }
    return;
  }

  customizerApplied = true;
  void import('../../shared/customizer.js').then((m) => {
    if (seq !== hydrationSeq) return;
    const effective = m.resolveEffectiveTokens({
      mode,
      preset: modeProfile?.preset,
      user: modeProfile?.tokens,
      urlSearch: search,
      safeMode: false
    });
    m.applyCustomizerToDocument(effective, modeProfile?.customCss ?? '', false);
    syncThemeMetaColor();
  });
}

export function markCustomizerApplied(applied: boolean): void {
  customizerApplied = applied;
  hydrationSeq += 1;
}

export function downloadPresetJson(payload: unknown, mode: AppThemeMode = 'tasbih'): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tasbihku-theme-${mode}.json`;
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
