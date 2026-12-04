import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { getLocalizedText, t } from '../../shared/i18n.js';
import type { EditorPageItem } from './dzikir-custom.store.js';
import {
  moveEditorPage,
  requestDeleteEditorPage,
  updateEditorPage,
  updateEditorPageTranslation
} from './dzikir-editor.logic.js';

export interface EditorPageCardProps {
  page: EditorPageItem;
  index: number;
  total: number;
  appLang: 'id' | 'en';
}

export function EditorPageCard({ page, index, total, appLang }: EditorPageCardProps): JSX.Element {
  const [transLang, setTransLang] = useState<'id' | 'en'>(appLang);
  const refValue = getLocalizedText(page.reference, appLang);

  return (
    <div class="editor-page-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontWeight: 700, color: 'var(--md-sys-color-primary)' }}>
          {t('editor_page_number', { num: index + 1 })}
        </span>
        <div style={{ display: 'flex', gap: '4px' }}>
          {index > 0 && (
            <button
              type="button"
              class="btn btn-icon btn-icon--plain"
              aria-label={t('editor_move_up')}
              onClick={() => moveEditorPage(index, -1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
              </svg>
            </button>
          )}
          {index < total - 1 && (
            <button
              type="button"
              class="btn btn-icon btn-icon--plain"
              aria-label={t('editor_move_down')}
              onClick={() => moveEditorPage(index, 1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <label class="label-medium editor-field-label" for={`editor-target-${page.id}`}>
        {t('editor_target_label')}
      </label>
      <input
        id={`editor-target-${page.id}`}
        type="number"
        value={page.target}
        placeholder={t('editor_target_label')}
        onInput={(e) =>
          updateEditorPage(index, { target: Number.parseInt((e.currentTarget as HTMLInputElement).value, 10) || 1 })
        }
      />

      <label class="label-medium editor-field-label" for={`editor-arabic-${page.id}`}>
        {t('editor_arabic_label')}
      </label>
      <input
        id={`editor-arabic-${page.id}`}
        type="text"
        dir="rtl"
        value={page.arabic}
        placeholder={t('editor_arabic_label')}
        onInput={(e) => updateEditorPage(index, { arabic: (e.currentTarget as HTMLInputElement).value })}
      />

      <label class="label-medium editor-field-label" for={`editor-latin-${page.id}`}>
        {t('editor_latin_label')}
      </label>
      <input
        id={`editor-latin-${page.id}`}
        type="text"
        value={page.latin}
        placeholder={t('editor_latin_label')}
        onInput={(e) => updateEditorPage(index, { latin: (e.currentTarget as HTMLInputElement).value })}
      />

      <label class="label-medium editor-field-label" for={`editor-ref-${page.id}`}>
        {t('editor_reference_label')}
      </label>
      <input
        id={`editor-ref-${page.id}`}
        type="text"
        value={refValue}
        placeholder={t('editor_reference_label')}
        onInput={(e) => updateEditorPage(index, { reference: (e.currentTarget as HTMLInputElement).value })}
      />

      <div style={{ marginTop: '4px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <label class="label-medium editor-field-label" style={{ marginBottom: 0 }} for={`editor-trans-${page.id}`}>
            {t('custom_azkar_trans_label')}
          </label>
          <select
            class="editor-select"
            aria-label={t('custom_azkar_trans_label')}
            value={transLang}
            onChange={(e) => setTransLang((e.currentTarget as HTMLSelectElement).value === 'en' ? 'en' : 'id')}
          >
            <option value="id">{t('custom_azkar_trans_lang_id')}</option>
            <option value="en">{t('custom_azkar_trans_lang_en')}</option>
          </select>
        </div>
        <textarea
          id={`editor-trans-${page.id}`}
          placeholder={t('editor_translation_label')}
          value={page.translation[transLang] || ''}
          onInput={(e) => updateEditorPageTranslation(index, transLang, (e.currentTarget as HTMLTextAreaElement).value)}
        />
      </div>

      <div class="card-actions">
        <button
          type="button"
          class="btn btn-icon btn-tonal-danger"
          aria-label={t('editor_delete_page')}
          onClick={() => requestDeleteEditorPage(index)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
