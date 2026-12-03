import type { VNode } from 'preact';
import { t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import {
  archiveHabitFromModal,
  closeHabitModal,
  deleteHabitFromModal,
  saveHabitFromModal
} from './habits-modal.logic.js';
import { requestNotificationPermissionAndRegister } from './habits-reminders.js';
import { habitEditingId, habitForm, habitModalMode } from './habits-ui.store.js';

const COLOR_OPTIONS = ['#8cd6b5', '#00897b', '#dcc48c', '#ff8a65', '#4fc3f7'];

export function HabitModalFooter(): VNode {
  const mode = habitModalMode.value;
  const f = habitForm.value;
  const editingHabit = habitEditingId.value ? state.habits.find((h) => h.id === habitEditingId.value) : undefined;

  return (
    <>
      <div
        id="habit-reminder-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          background: 'var(--md-sys-color-surface-container-highest)',
          padding: '10px 12px',
          borderRadius: 'var(--shape-corner-md)'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span class="label-medium" style={{ color: 'var(--md-sys-color-on-background)' }}>
            {t('habit_pengingat_harian')}
          </span>
          <span class="body-small" style={{ opacity: 0.6, marginTop: '2px' }}>
            {t('habit_kirim_notifikasi')}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="time"
            id="habit-input-reminder-time"
            value={f.reminderTime}
            style={{
              display: f.reminderEnabled ? 'block' : 'none',
              width: '90px',
              textAlign: 'center',
              padding: '8px 12px',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
              marginBottom: 0
            }}
            onInput={(e) => {
              habitForm.value = { ...habitForm.value, reminderTime: (e.currentTarget as HTMLInputElement).value };
            }}
          />
          <label class="switch">
            <input
              type="checkbox"
              id="habit-input-reminder-enabled"
              checked={f.reminderEnabled}
              onChange={(e) => {
                const checked = (e.currentTarget as HTMLInputElement).checked;
                habitForm.value = { ...habitForm.value, reminderEnabled: checked };
                if (checked) requestNotificationPermissionAndRegister();
              }}
            />
            <span class="slider" />
          </label>
        </div>
      </div>

      <span class="label-large" style={{ display: 'block', marginBottom: '8px' }}>
        {t('habit_select_color')}
      </span>
      <div
        id="habit-color-picker"
        style={{ display: 'flex', gap: '12px', marginBottom: '24px', justifyContent: 'center' }}
      >
        {COLOR_OPTIONS.map((hex) => (
          <button
            key={hex}
            type="button"
            class={`color-picker-dot${f.color === hex ? ' active' : ''}`}
            data-color={hex}
            aria-label={hex}
            style={{
              backgroundColor: hex,
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              cursor: 'pointer',
              border: 'none',
              padding: 0
            }}
            onClick={() => {
              habitForm.value = { ...habitForm.value, color: hex };
            }}
          />
        ))}
      </div>

      <div class="modal-actions" style={{ justifyContent: 'space-between', display: 'flex' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            class="btn btn-text"
            id="habit-btn-delete"
            style={{
              color: 'var(--md-sys-color-error)',
              display: mode === 'edit' ? 'block' : 'none',
              padding: '8px 0'
            }}
            onClick={() => deleteHabitFromModal()}
          >
            {t('btn_delete')}
          </button>
          <button
            type="button"
            class="btn btn-text"
            id="habit-btn-archive"
            style={{
              color: 'var(--md-sys-color-tertiary)',
              display: mode === 'edit' && !editingHabit?.archived ? 'block' : 'none',
              padding: '8px 0'
            }}
            onClick={() => archiveHabitFromModal()}
          >
            {t('btn_archive')}
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
          <button type="button" class="btn btn-text" onClick={() => closeHabitModal(false)}>
            {t('btn_cancel')}
          </button>
          <button
            type="button"
            class="btn btn-filled"
            style={{
              width: 'auto',
              padding: '0 24px',
              background: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)'
            }}
            onClick={() => saveHabitFromModal()}
          >
            {t('btn_save')}
          </button>
        </div>
      </div>
    </>
  );
}
