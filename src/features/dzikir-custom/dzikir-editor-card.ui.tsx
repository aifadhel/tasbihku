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

const MOVE_BTN_STYLE = { width: '32px', height: '32px', minWidth: '32px' };
const DEL_BTN_STYLE = {
  backgroundColor: 'rgba(255, 180, 171, 0.1)',
  color: '#ffb4ab',
  width: '48px',
  height: '48px',
  minWidth: '48px'
};
const TRANS_SELECT_STYLE = {
  background: 'var(--md-sys-color-surface-container-highest)',
  border: 'none',
  color: 'var(--md-sys-color-on-background)',
  borderRadius: '8px',
  padding: '4px 8px',
  fontSize: '0.75rem'
};
const TRANS_TEXTAREA_STYLE = {
  width: '100%',
  background: 'var(--md-sys-color-surface-container-highest)',
  border: 'none',
  color: 'var(--md-sys-color-on-background)',
  padding: '10px',
  borderRadius: '8px',
  fontFamily: 'inherit',
  fontSize: '0.9rem',
  resize: 'vertical' as const,
  minHeight: '50px',
  boxSizing: 'border-box' as const
};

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
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
        <span style={{ fontWeight: 700, color: 'var(--md-sys-color-primary)' }}>
          {t('editor_page_number', { num: index + 1 })}
        </span>
        <div style={{ display: 'flex', gap: '4px' }}>
          {index > 0 && (
            <button
              type="button"
              class="btn btn-icon"
              style={MOVE_BTN_STYLE}
              aria-label="Move page up"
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
              class="btn btn-icon"
              style={MOVE_BTN_STYLE}
              aria-label="Move page down"
              onClick={() => moveEditorPage(index, 1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <input
        type="number"
        value={page.target}
        placeholder="Target Jumlah (*)"
        aria-label="Target Jumlah"
        onInput={(e) =>
          updateEditorPage(index, { target: Number.parseInt((e.currentTarget as HTMLInputElement).value, 10) || 1 })
        }
      />
      <input
        type="text"
        value={page.arabic}
        placeholder="Teks Arab"
        aria-label="Teks Arab"
        onInput={(e) => updateEditorPage(index, { arabic: (e.currentTarget as HTMLInputElement).value })}
      />
      <input
        type="text"
        value={page.latin}
        placeholder="Teks Latin"
        aria-label="Teks Latin"
        onInput={(e) => updateEditorPage(index, { latin: (e.currentTarget as HTMLInputElement).value })}
      />
      <input
        type="text"
        value={refValue}
        placeholder="Referensi"
        aria-label="Referensi"
        onInput={(e) => updateEditorPage(index, { reference: (e.currentTarget as HTMLInputElement).value })}
      />

      <div style={{ marginTop: '4px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <label class="label-medium" style={{ opacity: 0.8 }} for={`editor-trans-${page.id}`}>
            {t('custom_azkar_trans_label')}
          </label>
          <select
            aria-label="Translation language"
            style={TRANS_SELECT_STYLE}
            value={transLang}
            onChange={(e) => setTransLang((e.currentTarget as HTMLSelectElement).value === 'en' ? 'en' : 'id')}
          >
            <option value="id">{t('custom_azkar_trans_lang_id')}</option>
            <option value="en">{t('custom_azkar_trans_lang_en')}</option>
          </select>
        </div>
        <textarea
          id={`editor-trans-${page.id}`}
          placeholder="Terjemahan..."
          style={TRANS_TEXTAREA_STYLE}
          value={page.translation[transLang] || ''}
          onInput={(e) => updateEditorPageTranslation(index, transLang, (e.currentTarget as HTMLTextAreaElement).value)}
        />
      </div>

      <div class="card-actions">
        <button
          type="button"
          class="btn btn-icon-edit"
          style={DEL_BTN_STYLE}
          aria-label={t('btn_delete')}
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
