import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { toggleHabitNumericalFields } from './habits-modal-presets.js';
import { habitForm } from './habits-ui.store.js';

export function HabitModalNumericalFields(): VNode {
  const f = habitForm.value;

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '16px',
          background: 'var(--md-sys-color-surface-container-highest)',
          padding: '10px 12px',
          borderRadius: 'var(--shape-corner-md)'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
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
        style={{ display: f.isNumerical ? 'flex' : 'none', gap: '12px', marginBottom: '16px' }}
      >
        <div style={{ flex: 1 }}>
          <label
            class="label-medium text-sub"
            style={{ marginBottom: '8px', display: 'block' }}
            for="habit-input-target-val"
          >
            {t('habit_nilai_target')}
          </label>
          <input
            type="number"
            id="habit-input-target-val"
            min="1"
            value={f.targetValue}
            style={{ marginBottom: 0 }}
            onInput={(e) => {
              const n = Number.parseInt((e.currentTarget as HTMLInputElement).value, 10);
              habitForm.value = { ...habitForm.value, targetValue: Number.isNaN(n) ? 100 : n };
            }}
          />
        </div>
        <div style={{ flex: 1 }}>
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
            style={{ marginBottom: 0 }}
            onInput={(e) => {
              habitForm.value = { ...habitForm.value, targetUnit: (e.currentTarget as HTMLInputElement).value };
            }}
          />
        </div>
      </div>
    </>
  );
}
