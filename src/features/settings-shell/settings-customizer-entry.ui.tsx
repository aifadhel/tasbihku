import type { ComponentType, JSX } from 'preact';
import { useState } from 'preact/hooks';
import {
  type AppThemeMode,
  findMatchingPreset,
  getModeThemeProfile,
  resolveModePreviewTokens
} from '../../shared/customizer-presets.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';

export function CustomizerLauncher(): JSX.Element {
  void stateSignals.language.value;
  const activeMode: AppThemeMode = stateSignals.appMode.value === 'habit' ? 'habit' : 'tasbih';
  const profile = stateSignals.themeProfile.value;
  const modeProfile = getModeThemeProfile(profile, activeMode);
  const tokens = resolveModePreviewTokens(profile, activeMode);
  const matched = findMatchingPreset(tokens);
  const hasCustomCss = Boolean(modeProfile?.customCss?.trim());
  const activeLabel = matched && !hasCustomCss ? t(`customizer_preset_${matched}`) : t('customizer_custom_badge');
  const dotColor = `oklch(0.84 ${tokens.seedChroma} ${tokens.seedHue})`;

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [Panel, setPanel] = useState<ComponentType | null>(null);

  const toggle = (): void => {
    const next = !open;
    setOpen(next);
    if (next && !Panel && !loading) {
      setLoading(true);
      setLoadFailed(false);
      import('./settings-customizer.ui.js')
        .then((m) => setPanel(() => m.SettingsCustomizerBody))
        .catch(() => setLoadFailed(true))
        .finally(() => setLoading(false));
    }
  };

  return (
    <section class="menu-section" aria-label={t('customizer_aria')}>
      <div class="menu-group">
        <button
          type="button"
          id="btn-toggle-customizer"
          class="menu-row menu-row--action"
          aria-expanded={open ? 'true' : 'false'}
          onClick={toggle}
        >
          <span class="menu-row-copy">
            <span class="menu-row-title">{t('customizer_entry_title')}</span>
            <span class="menu-row-desc">{t('customizer_entry_desc')}</span>
          </span>
          <span class="menu-row-trailing">
            <span class="customizer-entry-pill">
              <span
                class="customizer-entry-dot"
                style={{ '--entry-swatch': dotColor } as Record<string, string>}
                aria-hidden="true"
              />
              <span>{activeLabel}</span>
            </span>
            <svg
              class="menu-row-trailing-icon"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <use href="#icon-33" />
            </svg>
          </span>
        </button>
      </div>
      {open && loading ? (
        <p class="customizer-load-status" role="status">
          {t('customizer_loading')}
        </p>
      ) : null}
      {open && loadFailed && !Panel ? (
        <p class="customizer-load-status customizer-load-status--error" role="alert">
          {t('customizer_load_error')}
        </p>
      ) : null}
      {open && Panel ? <Panel /> : null}
    </section>
  );
}
