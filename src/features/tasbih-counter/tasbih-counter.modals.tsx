import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { applyNumberInputModal, closeNumberInputModal } from './tasbih-counter.logic.js';
import { numberModalState, timeModalState } from './tasbih-counter.store.js';
import { applyTimeInputModal, closeTimeInputModal } from './tasbih-counter.timers.js';

const LABEL_STYLE = { color: 'var(--md-sys-color-on-surface-variant)', marginTop: '8px' };

function useModalFocusRestore(open: boolean, focusRef: { current: HTMLInputElement | null }, selectAll = false): void {
  const prevFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (focusRef.current) {
        focusRef.current.focus();
        if (selectAll) focusRef.current.select();
      }
      return;
    }
    prevFocusRef.current?.focus();
    prevFocusRef.current = null;
  }, [open, focusRef, selectAll]);
}

export function TasbihModalsView(): JSX.Element {
  void stateSignals.language.value;
  const numModal = numberModalState.value;
  const timeModal = timeModalState.value;
  const numInputRef = useRef<HTMLInputElement | null>(null);
  const timeInputRef = useRef<HTMLInputElement | null>(null);
  useModalFocusRestore(numModal.open, numInputRef, true);
  useModalFocusRestore(timeModal.open, timeInputRef, false);

  const onTimeEnter = (e: KeyboardEvent): void => {
    if (e.key === 'Enter') applyTimeInputModal();
  };

  return (
    <>
      <div
        id="number-input-modal"
        class={`m3-modal-overlay${numModal.open ? ' active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="number-input-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeNumberInputModal(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closeNumberInputModal(false);
          }
        }}
      >
        <div class="modal-box" style={{ maxWidth: '320px', width: '90%' }}>
          <h3
            class="modal-title"
            id="number-input-title"
            style={{ textAlign: 'center', fontSize: '1.1rem', marginBottom: '8px' }}
          >
            {numModal.title || t('habit_input_angka')}
          </h3>
          <p
            id="number-input-desc"
            class="body-small"
            style={{
              textAlign: 'center',
              color: 'var(--md-sys-color-on-surface-variant)',
              marginBottom: '16px',
              display: numModal.desc ? 'block' : 'none'
            }}
          >
            {numModal.desc}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
            <input
              ref={numInputRef}
              type="number"
              id="number-input-value"
              value={numModal.value}
              style={{ width: '100%', textAlign: 'center', fontSize: '1.5rem', padding: '12px 8px', marginBottom: 0 }}
              onInput={(e) => {
                numberModalState.value = {
                  ...numberModalState.value,
                  value: (e.currentTarget as HTMLInputElement).value
                };
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyNumberInputModal();
              }}
            />
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-text" onClick={() => closeNumberInputModal(false)}>
              {t('btn_cancel')}
            </button>
            <button type="button" class="btn btn-filled" onClick={() => applyNumberInputModal()}>
              {t('btn_save')}
            </button>
          </div>
        </div>
      </div>

      <div
        id="time-input-modal"
        class={`m3-modal-overlay${timeModal.open ? ' active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="time-input-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeTimeInputModal(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closeTimeInputModal(false);
          }
        }}
      >
        <div class="modal-box">
          <h3 id="time-input-title" class="modal-title" style={{ textAlign: 'center' }}>
            {t('habit_atur_waktu_timer')}
          </h3>
          <div
            style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px', marginBottom: '24px' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <input
                ref={timeInputRef}
                type="number"
                id="time-input-m"
                min={0}
                max={999}
                value={timeModal.minutes}
                style={{ width: '80px', textAlign: 'center', fontSize: '1.5rem', padding: '12px 8px', marginBottom: 0 }}
                onInput={(e) => {
                  timeModalState.value = {
                    ...timeModalState.value,
                    minutes: (e.currentTarget as HTMLInputElement).value
                  };
                }}
                onKeyDown={onTimeEnter}
              />
              <label for="time-input-m" class="label-medium" style={LABEL_STYLE}>
                {t('habit_menit')}
              </label>
            </div>
            <span
              aria-hidden="true"
              style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '6px', color: 'var(--md-sys-color-outline)' }}
            >
              :
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <input
                type="number"
                id="time-input-s"
                min={0}
                max={59}
                value={timeModal.seconds}
                style={{ width: '80px', textAlign: 'center', fontSize: '1.5rem', padding: '12px 8px', marginBottom: 0 }}
                onInput={(e) => {
                  timeModalState.value = {
                    ...timeModalState.value,
                    seconds: (e.currentTarget as HTMLInputElement).value
                  };
                }}
                onKeyDown={onTimeEnter}
              />
              <label for="time-input-s" class="label-medium" style={LABEL_STYLE}>
                {t('habit_detik')}
              </label>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-text" onClick={() => closeTimeInputModal(false)}>
              {t('btn_cancel')}
            </button>
            <button type="button" class="btn btn-filled" onClick={() => applyTimeInputModal()}>
              {t('btn_save')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

let slotRegistered = false;

export function mountTasbihModals(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal', () => <TasbihModalsView />, 10);
}
