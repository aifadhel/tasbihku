import type { JSX } from 'preact';
import {
  applyCustomizerToDocument,
  type CustomizerTokens,
  clearCustomizerOverrides,
  resolveEffectiveTokens
} from '../../shared/customizer.js';
import type { AppThemeMode, ModeThemeProfile } from '../../shared/customizer-presets.js';
import { t } from '../../shared/i18n.js';
import { markCustomizerApplied, syncAppModeDataset, syncThemeMetaColor } from './theme-customizer.js';

export function applyModeThemeNow(
  mode: AppThemeMode,
  nextEntry: ModeThemeProfile | undefined,
  urlSearch: string,
  urlOverridden: boolean
): void {
  syncAppModeDataset(mode);
  if (!nextEntry && !urlOverridden) {
    clearCustomizerOverrides();
    markCustomizerApplied(false);
  } else {
    const resolved = resolveEffectiveTokens({
      mode,
      preset: nextEntry?.preset,
      user: nextEntry?.tokens as Partial<CustomizerTokens> | undefined,
      urlSearch,
      safeMode: false
    });
    applyCustomizerToDocument(resolved, nextEntry?.customCss ?? '', false);
    markCustomizerApplied(true);
  }
  syncThemeMetaColor();
}

interface CustomizerCssSectionProps {
  cssDraft: string;
  appliedCss: string;
  cssError: string;
  onDraftChange: (next: string) => void;
  onApply: () => void;
}

export function CustomizerCssSection({
  cssDraft,
  appliedCss,
  cssError,
  onDraftChange,
  onApply
}: CustomizerCssSectionProps): JSX.Element {
  const hasApplied = Boolean(appliedCss.trim());
  const defaultOpen = hasApplied || Boolean(cssError);

  return (
    <details class="customizer-advanced" open={defaultOpen || undefined}>
      <summary class="customizer-advanced-summary">
        <span class="label-medium">{t('customizer_css_summary')}</span>
        {hasApplied && <span class="customizer-badge">{t('customizer_css_active_badge')}</span>}
      </summary>
      <div class="customizer-css-box">
        <label class="label-medium" for="customizer-user-css">
          {t('customizer_css_label')}
        </label>
        <textarea
          id="customizer-user-css"
          class="customizer-css-input"
          rows={3}
          value={cssDraft}
          placeholder={t('customizer_css_placeholder')}
          onInput={(e) => onDraftChange((e.currentTarget as HTMLTextAreaElement).value)}
        />
        {cssError && (
          <p class="customizer-error" role="alert">
            {cssError}
          </p>
        )}
        <div class="customizer-actions">
          <button type="button" class="m3-btn-action" onClick={onApply}>
            {t('customizer_css_apply')}
          </button>
        </div>
      </div>
    </details>
  );
}

interface CustomizerActionsProps {
  editingLabel: string;
  otherLabel: string;
  safeMode: boolean;
  onReset: () => void;
  onCopy: () => void;
  onImportFile: (e: Event) => void;
  onExport: () => void;
}

export function CustomizerActionBar({
  editingLabel,
  otherLabel,
  safeMode,
  onReset,
  onCopy,
  onImportFile,
  onExport
}: CustomizerActionsProps): JSX.Element {
  return (
    <div class="customizer-actions">
      <button type="button" class="m3-chip-action" onClick={onReset}>
        {t('customizer_reset_mode', { mode: editingLabel })}
      </button>
      <button type="button" class="m3-chip-action" onClick={onCopy}>
        {t('customizer_copy_mode', { mode: otherLabel })}
      </button>
      <label class="m3-chip-action customizer-import-label">
        <span>{t('customizer_import')}</span>
        <input type="file" class="sr-only" accept=".json" disabled={safeMode} onChange={onImportFile} />
      </label>
      <button type="button" class="m3-chip-action" onClick={onExport}>
        {t('customizer_export')}
      </button>
    </div>
  );
}
