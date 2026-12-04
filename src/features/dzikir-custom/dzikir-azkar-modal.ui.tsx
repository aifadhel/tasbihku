import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { customAzkarModalState } from './dzikir-custom.store.js';
import { closeCustomAzkarModal, saveCustomAzkar } from './dzikir-library.logic.js';

const FIELD_STYLE = { width: '100%', padding: '12px', marginBottom: '16px', fontFamily: 'inherit' };
const TEXTAREA_STYLE = { ...FIELD_STYLE, resize: 'vertical' as const, minHeight: '60px' };
const ARABIC_STYLE = { ...TEXTAREA_STYLE, fontFamily: "'Amiri', serif", fontSize: '1.2rem' };

export function CustomAzkarModalView(): JSX.Element {
  void stateSignals.language.value;
  const form = customAzkarModalState.value;
  const nameRef = useRef<HTMLInputElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (form.open) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      nameRef.current?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [form.open]);

  const patch = (next: Partial<typeof form>): void => {
    customAzkarModalState.value = { ...customAzkarModalState.value, ...next };
  };

  return (
    <div
      id="custom-azkar-modal"
      class={`m3-modal-overlay${form.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-azkar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          closeCustomAzkarModal(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeCustomAzkarModal(false);
        }
      }}
    >
      <div class="modal-box" style={{ maxWidth: '400px', width: '90%' }}>
        <h3 id="custom-azkar-modal-title" class="modal-title" style={{ textAlign: 'center', marginBottom: '16px' }}>
          {t('custom_azkar_title')}
        </h3>

        <label class="label-large" for="custom-azkar-name" style={{ display: 'block', marginBottom: '8px' }}>
          {t('custom_azkar_name_label')}
        </label>
        <input
          ref={nameRef}
          type="text"
          id="custom-azkar-name"
          value={form.name}
          placeholder={t('custom_azkar_name_placeholder')}
          autoComplete="off"
          style={FIELD_STYLE}
          onInput={(e) => patch({ name: (e.currentTarget as HTMLInputElement).value })}
        />

        <label class="label-large" for="custom-azkar-arabic" style={{ display: 'block', marginBottom: '8px' }}>
          {t('custom_azkar_arabic_label')}
        </label>
        <textarea
          id="custom-azkar-arabic"
          dir="rtl"
          value={form.arabic}
          placeholder={t('custom_azkar_arabic_placeholder')}
          style={ARABIC_STYLE}
          onInput={(e) => patch({ arabic: (e.currentTarget as HTMLTextAreaElement).value })}
        />

        <label class="label-large" for="custom-azkar-latin" style={{ display: 'block', marginBottom: '8px' }}>
          {t('custom_azkar_latin_label')}
        </label>
        <textarea
          id="custom-azkar-latin"
          value={form.latin}
          placeholder={t('custom_azkar_latin_placeholder')}
          style={TEXTAREA_STYLE}
          onInput={(e) => patch({ latin: (e.currentTarget as HTMLTextAreaElement).value })}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <label class="label-large" for="custom-azkar-translation">
            {t('custom_azkar_trans_label')}
          </label>
          <select
            id="custom-azkar-trans-lang"
            class="editor-select"
            aria-label={t('custom_azkar_trans_label')}
            value={form.transLang}
            onChange={(e) => patch({ transLang: (e.currentTarget as HTMLSelectElement).value === 'en' ? 'en' : 'id' })}
          >
            <option value="id">{t('custom_azkar_trans_lang_id')}</option>
            <option value="en">{t('custom_azkar_trans_lang_en')}</option>
          </select>
        </div>
        <textarea
          id="custom-azkar-translation"
          value={form.translations[form.transLang] || ''}
          placeholder={t('custom_azkar_trans_placeholder')}
          style={TEXTAREA_STYLE}
          onInput={(e) =>
            patch({
              translations: {
                ...customAzkarModalState.value.translations,
                [form.transLang]: (e.currentTarget as HTMLTextAreaElement).value
              }
            })
          }
        />

        <label class="label-large" for="custom-azkar-target" style={{ display: 'block', marginBottom: '8px' }}>
          {t('custom_azkar_target_label')}
        </label>
        <input
          type="number"
          id="custom-azkar-target"
          value={form.target}
          min={1}
          style={{ width: '100%', padding: '12px', marginBottom: '24px', fontFamily: 'inherit' }}
          onInput={(e) => patch({ target: (e.currentTarget as HTMLInputElement).value })}
        />

        <div class="modal-actions">
          <button type="button" class="btn btn-text" onClick={() => closeCustomAzkarModal(false)}>
            {t('btn_cancel')}
          </button>
          <button type="button" class="btn btn-filled" onClick={() => saveCustomAzkar()}>
            {t('btn_save')}
          </button>
        </div>
      </div>
    </div>
  );
}
