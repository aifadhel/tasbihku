import '@preact/signals';
import './settings-customizer.css';

import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { ports } from '../../app/ports.js';
import {
  type CustomizerTokens,
  CustomizerTokensSchema,
  DEFAULT_CUSTOMIZER,
  parseCustomizerProfileJson,
  resolveEffectiveTokens,
  THEME_PRESETS,
  validateCustomCss
} from '../../shared/customizer.js';
import {
  type AppThemeMode,
  findMatchingPreset,
  getModeDefaultPreset,
  getModeThemeProfile,
  hasUrlTokenOverrides,
  type ModeThemeProfile,
  setModeThemeProfile
} from '../../shared/customizer-presets.js';
import { registerTranslations, t } from '../../shared/i18n.js';
import { SchemaForm } from '../../shared/schema-form.js';
import { saveState, state, stateSignals } from '../../shared/store.js';
import customizerI18n from './settings-customizer.i18n.json';
import { applyModeThemeNow, CustomizerActionBar, CustomizerCssSection } from './settings-customizer-css.ui.js';
import { CustomizerModeBar, CustomizerPresetGrid, CustomizerPreview } from './settings-customizer-preview.ui.js';
import menuI18n from './settings-menu.i18n.json';
import { downloadPresetJson, hydrateThemeOverrides, readPresetImportFile } from './theme-customizer.js';

registerTranslations(menuI18n);
registerTranslations(customizerI18n);

export function SettingsCustomizerBody(): JSX.Element {
  void stateSignals.language.value;
  const activeMode: AppThemeMode = stateSignals.appMode.value === 'habit' ? 'habit' : 'tasbih';
  const [editingMode, setEditingMode] = useState<AppThemeMode>(activeMode);
  const fullProfile = stateSignals.themeProfile.value;
  const modeProfile = getModeThemeProfile(fullProfile, editingMode);
  const urlSearch = typeof window !== 'undefined' ? (window.location?.search ?? '') : '';
  const safeMode = typeof document !== 'undefined' && document.documentElement?.dataset?.safeMode === '1';
  const effective = resolveEffectiveTokens({
    mode: editingMode,
    preset: modeProfile?.preset,
    user: modeProfile?.tokens as Partial<CustomizerTokens> | undefined,
    urlSearch,
    safeMode
  });
  const defaultPreset = getModeDefaultPreset(editingMode);
  const matchedPreset = findMatchingPreset(effective, THEME_PRESETS, DEFAULT_CUSTOMIZER);
  const isCustom = !matchedPreset || Boolean(modeProfile?.customCss?.trim());
  const urlOverridden = !safeMode && hasUrlTokenOverrides(urlSearch);
  const otherMode: AppThemeMode = editingMode === 'tasbih' ? 'habit' : 'tasbih';
  const editingLabel = t(`customizer_mode_${editingMode}`);
  const otherLabel = t(`customizer_mode_${otherMode}`);
  const [cssDraft, setCssDraft] = useState(modeProfile?.customCss ?? '');
  const [cssError, setCssError] = useState('');

  useEffect(() => setEditingMode(activeMode), [activeMode]);
  useEffect(() => setCssDraft(modeProfile?.customCss ?? ''), [modeProfile?.customCss]);
  useEffect(() => () => hydrateThemeOverrides(), []);

  const applyForMode = (mode: AppThemeMode, nextEntry: ModeThemeProfile | undefined): void => {
    if (!safeMode) applyModeThemeNow(mode, nextEntry, urlSearch, urlOverridden);
  };

  const commit = (nextEntry: ModeThemeProfile | undefined): void => {
    if (safeMode) return;
    state.themeProfile = setModeThemeProfile(state.themeProfile, editingMode, nextEntry);
    saveState();
    applyForMode(editingMode, nextEntry);
  };

  const applyCssDraft = (): void => {
    const checked = validateCustomCss(cssDraft);
    if (!checked.ok) {
      const msg = checked.reason === 'too-large' ? t('customizer_css_err_size') : t('customizer_css_err_import');
      setCssError(msg);
      return void ports.notify.toast(msg);
    }
    setCssError('');
    const nextCss = checked.css.trim() ? checked.css : undefined;
    commit(matchedPreset === defaultPreset && !nextCss ? undefined : { ...modeProfile, customCss: nextCss });
    void ports.notify.toast(t('customizer_applied'));
  };

  const handleReset = (): void => {
    setCssDraft('');
    setCssError('');
    commit(undefined);
    void ports.notify.toast(t('customizer_reset_done', { mode: editingLabel }));
  };

  const handleCopy = (): void => {
    const nextCss = modeProfile?.customCss?.trim() ? modeProfile.customCss : undefined;
    const nextOther: ModeThemeProfile | undefined =
      matchedPreset === getModeDefaultPreset(otherMode) && !nextCss
        ? undefined
        : { preset: matchedPreset, tokens: { ...effective }, customCss: nextCss };
    state.themeProfile = setModeThemeProfile(state.themeProfile, otherMode, nextOther);
    saveState();
    void ports.notify.toast(t('customizer_copied_done', { mode: otherLabel }));
  };

  const handleImport = (e: Event): void =>
    readPresetImportFile(e, (txt) => {
      const res = parseCustomizerProfileJson(txt);
      if (!res.ok) return void ports.notify.toast(t('customizer_import_err'));
      setCssError('');
      setCssDraft(res.data.customCss ?? '');
      commit({
        preset: res.data.preset,
        tokens: res.data.tokens as Record<string, number> | undefined,
        customCss: res.data.customCss
      });
      void ports.notify.toast(t('customizer_applied'));
    });

  const keptCss = modeProfile?.customCss?.trim() ? modeProfile.customCss : undefined;

  return (
    <div class="customizer-panel" data-feature="settings-shell" data-part="customizer">
      <CustomizerModeBar
        editingMode={editingMode}
        fullProfile={fullProfile}
        onSelect={(m) => {
          const nextEntry = getModeThemeProfile(state.themeProfile, m);
          setEditingMode(m);
          setCssDraft(nextEntry?.customCss ?? '');
          setCssError('');
          applyForMode(m, nextEntry);
        }}
      />
      {editingMode !== activeMode && (
        <p class="customizer-notice">
          {t('customizer_preview_mode_notice', { editing: editingLabel, active: t(`customizer_mode_${activeMode}`) })}
        </p>
      )}
      {safeMode && <p class="customizer-notice">{t('customizer_safe_notice')}</p>}
      {urlOverridden && <p class="customizer-notice">{t('customizer_url_notice')}</p>}
      <fieldset class="customizer-fieldset" disabled={safeMode}>
        <CustomizerPresetGrid
          matchedPreset={matchedPreset}
          defaultPreset={defaultPreset}
          isCustom={isCustom}
          onPick={(id, isDef) => {
            setCssError('');
            commit(
              isDef && !keptCss ? undefined : { preset: id, tokens: { ...THEME_PRESETS[id] }, customCss: keptCss }
            );
          }}
        />
        <CustomizerPreview />
        <SchemaForm
          schema={CustomizerTokensSchema}
          value={effective}
          idPrefix="theme-customizer"
          translate={t}
          onChange={(nextTokens) => {
            const tokens = nextTokens as Record<string, number>;
            const nextMatched = findMatchingPreset(tokens, THEME_PRESETS, DEFAULT_CUSTOMIZER);
            commit(
              nextMatched === defaultPreset && !keptCss
                ? undefined
                : { preset: nextMatched, tokens, customCss: keptCss }
            );
          }}
        />
        <CustomizerCssSection
          cssDraft={cssDraft}
          appliedCss={modeProfile?.customCss ?? ''}
          cssError={cssError}
          onDraftChange={(next) => {
            setCssError('');
            setCssDraft(next);
          }}
          onApply={applyCssDraft}
        />
        <CustomizerActionBar
          editingLabel={editingLabel}
          otherLabel={otherLabel}
          safeMode={safeMode}
          onReset={handleReset}
          onCopy={handleCopy}
          onImportFile={handleImport}
          onExport={() =>
            downloadPresetJson(
              { version: 1, preset: matchedPreset, tokens: effective, customCss: modeProfile?.customCss ?? '' },
              editingMode
            )
          }
        />
      </fieldset>
    </div>
  );
}
