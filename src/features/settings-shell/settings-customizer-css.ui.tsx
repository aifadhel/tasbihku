import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';

interface CustomizerCssSectionProps {
  cssDraft: string;
  cssError: string;
  safeMode: boolean;
  onDraftChange: (next: string) => void;
  onApply: () => void;
  onReset: () => void;
  onImportFile: (e: Event) => void;
}

export function CustomizerCssSection({
  cssDraft,
  cssError,
  safeMode,
  onDraftChange,
  onApply,
  onReset,
  onImportFile
}: CustomizerCssSectionProps): JSX.Element {
  return (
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
        <button type="button" class="m3-chip-action" onClick={onReset}>
          {t('customizer_reset')}
        </button>
        <label class="m3-chip-action customizer-import-label">
          <span>{t('customizer_import')}</span>
          <input type="file" class="sr-only" accept=".json" disabled={safeMode} onChange={onImportFile} />
        </label>
      </div>
    </div>
  );
}
