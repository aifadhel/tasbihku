import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { customAzkarModalState } from './dzikir-custom.store.js';
import { closeCustomAzkarModal, saveCustomAzkar } from './dzikir-library.logic.js';

export function CustomAzkarModalView(): JSX.Element {
  void stateSignals.language.value;
  const form = customAzkarModalState.value;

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
      <div class="modal-box m3-sheet-dialog dzikir-custom-azkar-box">
        <h3 id="custom-azkar-modal-title" class="modal-title dzikir-azkar-title">
          {t('custom_azkar_title')}
        </h3>

        <label class="label-large dzikir-azkar-label" for="custom-azkar-name">
          {t('custom_azkar_name_label')}
        </label>
        <input
          type="text"
          id="custom-azkar-name"
          class="dzikir-azkar-field"
          data-autofocus="true"
          value={form.name}
          placeholder={t('custom_azkar_name_placeholder')}
          autoComplete="off"
          onInput={(e) => patch({ name: (e.currentTarget as HTMLInputElement).value })}
        />

        <label class="label-large dzikir-azkar-label" for="custom-azkar-arabic">
          {t('custom_azkar_arabic_label')}
        </label>
        <textarea
          id="custom-azkar-arabic"
          class="dzikir-azkar-field dzikir-azkar-textarea dzikir-azkar-arabic"
          dir="rtl"
          lang="ar"
          value={form.arabic}
          placeholder={t('custom_azkar_arabic_placeholder')}
          onInput={(e) => patch({ arabic: (e.currentTarget as HTMLTextAreaElement).value })}
        />

        <label class="label-large dzikir-azkar-label" for="custom-azkar-latin">
          {t('custom_azkar_latin_label')}
        </label>
        <textarea
          id="custom-azkar-latin"
          class="dzikir-azkar-field dzikir-azkar-textarea"
          value={form.latin}
          placeholder={t('custom_azkar_latin_placeholder')}
          onInput={(e) => patch({ latin: (e.currentTarget as HTMLTextAreaElement).value })}
        />

        <div class="dzikir-trans-row">
          <label class="label-large" for="custom-azkar-translation">
            {t('custom_azkar_trans_label')}
          </label>
          <select
            id="custom-azkar-trans-lang"
            class="editor-select m3-select--inline"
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
          class="dzikir-azkar-field dzikir-azkar-textarea"
          value={form.translations[form.transLang] || ''}
          placeholder={t('custom_azkar_trans_placeholder')}
          onInput={(e) =>
            patch({
              translations: {
                ...customAzkarModalState.value.translations,
                [form.transLang]: (e.currentTarget as HTMLTextAreaElement).value
              }
            })
          }
        />

        <label class="label-large dzikir-azkar-label" for="custom-azkar-target">
          {t('custom_azkar_target_label')}
        </label>
        <input
          type="number"
          inputMode="numeric"
          id="custom-azkar-target"
          class="dzikir-azkar-field dzikir-azkar-target"
          value={form.target}
          min={1}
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
