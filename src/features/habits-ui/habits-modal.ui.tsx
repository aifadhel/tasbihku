import type { VNode } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import azkarData from '../../data/azkar.json';
import { getLocalizedText, t } from '../../shared/i18n.js';
import type { LocalizedText } from '../../shared/state.schema.js';
import { stateSignals } from '../../shared/store.js';
import { closeHabitModal } from './habits-modal.logic.js';
import { HabitModalFooter } from './habits-modal-footer.ui.js';
import { HabitModalNumericalFields } from './habits-modal-numerical.ui.js';
import { applyHabitPreset } from './habits-modal-presets.js';
import { HabitModalScheduleFields } from './habits-modal-schedule.ui.js';
import { habitForm, habitModalMode, habitModalOpen } from './habits-ui.store.js';
import type { RoutineSectionKey } from './habits-ui.types.js';

const PRESETS = [
  { key: 'tilawah', icon: '#icon-27', labelKey: 'preset_tilawah_name_short' },
  { key: 'dhuha', icon: '#icon-28', labelKey: 'preset_dhuha_name_short' },
  { key: 'sedekah', icon: '#icon-29', labelKey: 'preset_sedekah_name_short' },
  { key: 'tahajjud', icon: '#icon-30', labelKey: 'preset_tahajjud_name_short' }
];

interface AzkarOption {
  id: string | number;
  name?: LocalizedText;
}

export function HabitModalView(): VNode {
  void stateSignals.language.value;
  const open = habitModalOpen.value;
  const mode = habitModalMode.value;
  const f = habitForm.value;
  const customAzkar = (stateSignals.customAzkar.value || []) as unknown as AzkarOption[];
  const nameRef = useRef<HTMLInputElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (open) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      nameRef.current?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [open]);

  return (
    <div
      id="habit-modal"
      class={`m3-modal-overlay${open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeHabitModal(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeHabitModal(false);
        }
      }}
    >
      <div class="modal-box m3-sheet-dialog">
        <h3 class="modal-title" id="habit-modal-title">
          {mode === 'edit' ? t('habit_edit_kebiasaan') : t('habit_tambah_kebiasaan')}
        </h3>
        <div class="habit-preset-container">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              class="preset-btn"
              data-preset={p.key}
              onClick={() => applyHabitPreset(p.key)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <use href={p.icon} />
              </svg>
              <span>{t(p.labelKey)}</span>
            </button>
          ))}
        </div>
        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-input-name">
          {t('habit_nama_kebiasaan')}
        </label>
        <input
          ref={nameRef}
          type="text"
          id="habit-input-name"
          value={f.name}
          placeholder={t('habit_nama_placeholder')}
          autocomplete="off"
          style={{ marginBottom: '16px' }}
          onInput={(e) => {
            habitForm.value = { ...habitForm.value, name: (e.currentTarget as HTMLInputElement).value };
          }}
        />
        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-input-desc">
          {t('habit_deskripsi_label')}
        </label>
        <textarea
          id="habit-input-desc"
          value={f.description}
          placeholder={t('habit_deskripsi_placeholder')}
          style={{ marginBottom: '16px' }}
          onInput={(e) => {
            habitForm.value = { ...habitForm.value, description: (e.currentTarget as HTMLTextAreaElement).value };
          }}
        />
        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-input-tags">
          {t('habit_label_kategori')}
        </label>
        <input
          type="text"
          id="habit-input-tags"
          value={f.tagsText}
          placeholder={t('habit_label_placeholder')}
          autocomplete="off"
          style={{ marginBottom: '16px' }}
          onInput={(e) => {
            habitForm.value = { ...habitForm.value, tagsText: (e.currentTarget as HTMLInputElement).value };
          }}
        />
        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-input-routine">
          {t('habit_bagian_rutinitas')}
        </label>
        <select
          id="habit-input-routine"
          value={f.routineSection}
          onChange={(e) => {
            habitForm.value = {
              ...habitForm.value,
              routineSection: (e.currentTarget as HTMLSelectElement).value as RoutineSectionKey
            };
          }}
        >
          <option value="anytime">{t('habit_bebas_kapan_saja')}</option>
          <option value="pagi">{t('routine_pagi')}</option>
          <option value="siang">{t('routine_siang')}</option>
          <option value="sore">{t('routine_sore')}</option>
          <option value="malam">{t('routine_malam')}</option>
        </select>

        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-input-linked-dzikir">
          {t('habit_hubungkan_dzikir')}
        </label>
        <select
          id="habit-input-linked-dzikir"
          value={f.linkedDzikirId}
          onChange={(e) => {
            habitForm.value = { ...habitForm.value, linkedDzikirId: (e.currentTarget as HTMLSelectElement).value };
          }}
        >
          <option value="">{t('habit_tidak_ada_link')}</option>
          <option value="guided-pagi">{t('habit_sesi_dzikir_pagi')}</option>
          <option value="guided-petang">{t('habit_sesi_dzikir_petang')}</option>
          <option value="guided-wirid">{t('habit_sesi_wirid')}</option>
          {Array.isArray(azkarData) && (
            <optgroup label={t('habit_library_group')}>
              {(azkarData as AzkarOption[]).map((z) => (
                <option key={`lib-${z.id}`} value={`library-${z.id}`}>
                  {getLocalizedText(z.name)}
                </option>
              ))}
            </optgroup>
          )}
          {customAzkar.length > 0 && (
            <optgroup label={t('custom_azkar_group')}>
              {customAzkar.map((z) => (
                <option key={`cust-${z.id}`} value={`custom-${z.id}`}>
                  {getLocalizedText(z.name)}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <HabitModalNumericalFields />
        <HabitModalScheduleFields />
        <HabitModalFooter />
      </div>
    </div>
  );
}
