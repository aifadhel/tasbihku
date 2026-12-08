import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { toggleHabitNumericalFields } from './habits-modal-presets.js';
import { habitForm } from './habits-ui.store.js';

export function HabitModalNumericalFields(): VNode {
  const f = habitForm.value;
  const [targetText, setTargetText] = useState(String(f.targetValue));

  useEffect(() => {
    setTargetText(String(f.targetValue));
  }, [f.targetValue]);

  return (
    <>
      <div class="habit-modal-switch-card">
        <div class="habit-modal-switch-copy">
          <span id="habit-numerical-label" class="label-medium" style={{ color: 'var(--md-sys-color-on-background)' }}>
            {t('habit_target_angka')}
          </span>
          <span class="body-small" style={{ color: 'var(--md-sys-color-on-surface-variant)', marginTop: '2px' }}>
            {t('habit_gunakan_target')}
          </span>
        </div>
        <label class="switch">
          <input
            type="checkbox"
            id="habit-input-numerical"
            aria-labelledby="habit-numerical-label"
            checked={f.isNumerical}
            onChange={(e) => toggleHabitNumericalFields((e.currentTarget as HTMLInputElement).checked)}
          />
          <span class="slider" />
        </label>
      </div>

      <div
        id="habit-numerical-fields-container"
        class="habit-two-col-row"
        style={{ display: f.isNumerical ? 'grid' : 'none' }}
      >
        <div>
          <label
            class="label-medium text-sub"
            style={{ marginBottom: '8px', display: 'block' }}
            for="habit-input-target-val"
          >
            {t('habit_nilai_target')}
          </label>
          <input
            type="number"
            inputMode="numeric"
            id="habit-input-target-val"
            min="1"
            value={targetText}
            style={{ marginBottom: 0, width: '100%' }}
            onInput={(e) => {
              const raw = (e.currentTarget as HTMLInputElement).value;
              setTargetText(raw);
              const n = Number.parseInt(raw, 10);
              if (!Number.isNaN(n) && n >= 1) habitForm.value = { ...habitForm.value, targetValue: n };
            }}
            onBlur={() => {
              const n = Number.parseInt(targetText, 10);
              const valid = Number.isNaN(n) || n < 1 ? 100 : n;
              setTargetText(String(valid));
              if (valid !== habitForm.value.targetValue) habitForm.value = { ...habitForm.value, targetValue: valid };
            }}
          />
        </div>
        <div>
          <label
            class="label-medium text-sub"
            style={{ marginBottom: '8px', display: 'block' }}
            for="habit-input-target-unit"
          >
            {t('habit_satuan_target')}
          </label>
          <input
            type="text"
            id="habit-input-target-unit"
            value={f.targetUnit}
            placeholder={t('habit_satuan_placeholder')}
            style={{ marginBottom: 0, width: '100%' }}
            onInput={(e) => {
              habitForm.value = { ...habitForm.value, targetUnit: (e.currentTarget as HTMLInputElement).value };
            }}
          />
        </div>
      </div>
    </>
  );
}
