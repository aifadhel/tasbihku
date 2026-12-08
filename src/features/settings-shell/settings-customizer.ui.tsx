import './settings-customizer.css';

import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { ports } from '../../app/ports.js';
import {
  applyCustomizerToDocument,
  type CustomizerTokens,
  CustomizerTokensSchema,
  DEFAULT_CUSTOMIZER,
  parseCustomizerProfileJson,
  resolveEffectiveTokens,
  THEME_PRESETS,
  validateCustomCss
} from '../../shared/customizer.js';
import { registerTranslations, t } from '../../shared/i18n.js';
import { SchemaForm } from '../../shared/schema-form.js';
import { saveState, state, stateSignals } from '../../shared/store.js';
import customizerI18n from './settings-customizer.i18n.json';
import { CustomizerCssSection } from './settings-customizer-css.ui.js';
import {
  CUSTOMIZER_PRESET_SPECS,
  downloadPresetJson,
  findMatchingPreset,
  hasUrlTokenOverrides,
  readPresetImportFile,
  syncThemeMetaColor
} from './theme-settings.js';

registerTranslations(customizerI18n);

const SWATCHES = ['primary', 'container', 'secondary', 'surface'] as const;

export function SettingsCustomizerBody(): JSX.Element {
  void stateSignals.language.value;
  const profile = stateSignals.themeProfile.value ?? {};
  const urlSearch = typeof window !== 'undefined' ? (window.location?.search ?? '') : '';
  const safeMode = typeof document !== 'undefined' && document.documentElement?.dataset?.safeMode === '1';
  const effective = resolveEffectiveTokens({
    preset: profile.preset,
    user: profile.tokens as Partial<CustomizerTokens> | undefined,
    urlSearch,
    safeMode
  });
  const matchedPreset = findMatchingPreset(effective, THEME_PRESETS, DEFAULT_CUSTOMIZER);
  const isCustom = !matchedPreset || Boolean(profile.customCss?.trim());
  const urlOverridden = !safeMode && hasUrlTokenOverrides(urlSearch);
  const [cssDraft, setCssDraft] = useState(profile.customCss ?? '');
  const [cssError, setCssError] = useState('');

  useEffect(() => setCssDraft(profile.customCss ?? ''), [profile.customCss]);

  const commitProfile = (next: { preset?: string; tokens?: Record<string, number>; customCss?: string }): void => {
    if (safeMode) return;
    state.themeProfile = next;
    saveState();
    const resolved = resolveEffectiveTokens({
      preset: next.preset,
      user: next.tokens as Partial<CustomizerTokens> | undefined,
      urlSearch,
      safeMode
    });
    applyCustomizerToDocument(resolved, next.customCss ?? '', safeMode);
    syncThemeMetaColor();
  };

  const applyCssDraft = (): void => {
    const checked = validateCustomCss(cssDraft);
    if (!checked.ok) {
      const msg = checked.reason === 'too-large' ? t('customizer_css_err_size') : t('customizer_css_err_import');
      setCssError(msg);
      return void ports.notify.toast(msg);
    }
    setCssError('');
    commitProfile({ ...profile, customCss: checked.css });
    void ports.notify.toast(t('customizer_applied'));
  };

  const handleReset = (): void => {
    setCssDraft('');
    setCssError('');
    state.themeProfile = undefined;
    saveState();
    applyCustomizerToDocument(
      urlOverridden ? resolveEffectiveTokens({ urlSearch, safeMode }) : DEFAULT_CUSTOMIZER,
      '',
      !urlOverridden
    );
    syncThemeMetaColor();
    void ports.notify.toast(t('customizer_reset_done'));
  };

  const handleImportFile = (e: Event): void =>
    readPresetImportFile(e, (txt) => {
      const res = parseCustomizerProfileJson(txt);
      if (!res.ok) return void ports.notify.toast(t('customizer_import_err'));
      setCssError('');
      setCssDraft(res.data.customCss ?? '');
      commitProfile({
        preset: res.data.preset,
        tokens: res.data.tokens as Record<string, number> | undefined,
        customCss: res.data.customCss
      });
      void ports.notify.toast(t('customizer_applied'));
    });

  const handleExport = (): void =>
    downloadPresetJson({ version: 1, preset: matchedPreset, tokens: effective, customCss: profile.customCss ?? '' });

  return (
    <div class="customizer-panel" data-feature="settings-shell" data-part="customizer">
      {safeMode && <p class="customizer-notice">{t('customizer_safe_notice')}</p>}
      {urlOverridden && <p class="customizer-notice">{t('customizer_url_notice')}</p>}
      <fieldset class="customizer-fieldset" disabled={safeMode}>
        <div>
          <div class="customizer-section-head">
            <span class="label-medium">{t('customizer_presets')}</span>
            {isCustom && <span class="customizer-badge">{t('customizer_custom_badge')}</span>}
          </div>
          <div class="customizer-presets-row">
            {CUSTOMIZER_PRESET_SPECS.map(({ id, key, swatch }) => (
              <button
                key={id}
                type="button"
                class={`m3-chip-action${matchedPreset === id ? ' active' : ''}`}
                aria-pressed={matchedPreset === id ? 'true' : 'false'}
                onClick={() => {
                  setCssError('');
                  commitProfile({ ...profile, preset: id, tokens: THEME_PRESETS[id] as Record<string, number> });
                }}
              >
                <span
                  class="customizer-preset-swatch"
                  style={{ '--preset-swatch': swatch } as Record<string, string>}
                  aria-hidden="true"
                />
                <span>{t(key)}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span class="label-medium">{t('customizer_preview_label')}</span>
          <div class="customizer-preview-strip">
            {SWATCHES.map((k) => (
              <span key={k} class={`customizer-swatch-tile customizer-swatch-tile--${k}`}>
                {t(`customizer_swatch_${k}`)}
              </span>
            ))}
          </div>
        </div>
        <SchemaForm
          schema={CustomizerTokensSchema}
          value={effective}
          idPrefix="theme-customizer"
          translate={t}
          onChange={(nextTokens) => {
            const tokens = nextTokens as unknown as Record<string, number>;
            commitProfile({
              ...profile,
              preset: findMatchingPreset(tokens, THEME_PRESETS, DEFAULT_CUSTOMIZER),
              tokens
            });
          }}
        />
        <CustomizerCssSection
          cssDraft={cssDraft}
          cssError={cssError}
          safeMode={safeMode}
          onDraftChange={(next) => {
            setCssError('');
            setCssDraft(next);
          }}
          onApply={applyCssDraft}
          onReset={handleReset}
          onImportFile={handleImportFile}
        />
      </fieldset>
      <div class="customizer-actions">
        <button type="button" class="m3-chip-action" onClick={handleExport}>
          {t('customizer_export')}
        </button>
      </div>
    </div>
  );
}
