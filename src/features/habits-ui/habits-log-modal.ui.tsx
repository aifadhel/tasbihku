import type { VNode } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { state, stateSignals } from '../../shared/store.js';
import { closeHabitLogModal, saveHabitLogFromModal, skipHabitLogFromModal } from './habits-log-modal.logic.js';
import { habitLogState } from './habits-ui.store.js';

export function HabitLogModalView(): VNode {
  const lang = stateSignals.language.value === 'en' ? 'en-US' : 'id-ID';
  const log = habitLogState.value;
  const habit = log.habitId ? state.habits.find((h) => h.id === log.habitId) : undefined;
  const valRef = useRef<HTMLInputElement | null>(null);
  const noteRef = useRef<HTMLTextAreaElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (log.open) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      (habit?.isNumerical ? valRef.current : noteRef.current)?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [log.open, habit?.isNumerical]);

  let titleText = t('habit_log_title');
  if (log.dateStr) {
    const parts = log.dateStr.split('-').map(Number);
    const yr = parts[0] ?? 2026;
    const mo = parts[1] ?? 1;
    const dy = parts[2] ?? 1;
    const dateFormatted = new Date(yr, mo - 1, dy).toLocaleDateString(lang, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    titleText = `${t('habit_log_title')}: ${dateFormatted}`;
  }

  return (
    <div
      id="habit-log-modal"
      class={`m3-modal-overlay${log.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-log-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeHabitLogModal(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeHabitLogModal(false);
        }
      }}
    >
      <div class="modal-box" style={{ maxWidth: '360px', width: '90%' }}>
        <h3 class="modal-title" id="habit-log-modal-title" style={{ textAlign: 'center', marginBottom: '16px' }}>
          {titleText}
        </h3>

        <div
          id="habit-log-numerical-section"
          style={{ display: habit?.isNumerical ? 'block' : 'none', marginBottom: '16px' }}
        >
          <label
            class="label-large"
            style={{ display: 'block', marginBottom: '8px' }}
            id="habit-log-value-label"
            for="habit-log-value"
          >
            {t('habit_log_value')}
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              ref={valRef}
              type="number"
              id="habit-log-value"
              min="0"
              value={log.value}
              style={{
                flexGrow: 1,
                marginBottom: 0,
                textAlign: 'center',
                fontSize: '1.25rem',
                padding: '12px',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
              onInput={(e) => {
                const n = Number.parseInt((e.currentTarget as HTMLInputElement).value, 10);
                habitLogState.value = { ...habitLogState.value, value: Number.isNaN(n) ? 0 : n };
              }}
            />
            <span
              id="habit-log-unit"
              style={{
                fontWeight: 600,
                color: 'var(--md-sys-color-on-surface-variant)',
                fontSize: '1rem',
                minWidth: '50px'
              }}
            >
              {habit?.targetUnit || t('habit_kali')}
            </span>
          </div>
        </div>

        <label class="label-large" style={{ display: 'block', marginBottom: '8px' }} for="habit-log-note">
          {t('habit_log_note')}
        </label>
        <textarea
          ref={noteRef}
          id="habit-log-note"
          value={log.note}
          placeholder={t('habit_log_note_placeholder')}
          style={{
            marginBottom: '24px',
            minHeight: '80px',
            width: '100%',
            padding: '12px',
            fontFamily: 'inherit',
            fontSize: '0.95rem',
            boxSizing: 'border-box',
            resize: 'vertical'
          }}
          onInput={(e) => {
            habitLogState.value = { ...habitLogState.value, note: (e.currentTarget as HTMLTextAreaElement).value };
          }}
        />

        <div
          class="modal-actions"
          style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <button type="button" class="btn btn-text" onClick={() => closeHabitLogModal(false)}>
            {t('btn_cancel')}
          </button>
          <div style={{ flexGrow: 1 }} />
          <button type="button" class="btn btn-text btn-danger" onClick={() => skipHabitLogFromModal()}>
            {t('btn_skip')}
          </button>
          <button type="button" class="btn btn-filled" onClick={() => saveHabitLogFromModal()}>
            {t('btn_save')}
          </button>
        </div>
      </div>
    </div>
  );
}
