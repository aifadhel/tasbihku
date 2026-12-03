import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { applyNumberInputModal, closeNumberInputModal } from './tasbih-counter.logic.js';
import { numberModalState, timeModalState } from './tasbih-counter.store.js';
import { applyTimeInputModal, closeTimeInputModal } from './tasbih-counter.timers.js';

const SAVE_BTN_STYLE = {
  width: 'auto',
  padding: '0 24px',
  background: 'var(--md-sys-color-primary-container)',
  color: 'var(--md-sys-color-on-primary-container)'
};

export function TasbihModalsView(): JSX.Element {
  void stateSignals.language.value;
  const numModal = numberModalState.value;
  const timeModal = timeModalState.value;
  const numInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (numModal.open && numInputRef.current) {
      numInputRef.current.focus();
      numInputRef.current.select();
    }
  }, [numModal.open]);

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
              opacity: 0.7,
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
            <button type="button" class="btn btn-filled" style={SAVE_BTN_STYLE} onClick={() => applyNumberInputModal()}>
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
              <span class="label-medium" style={{ opacity: 0.6, marginTop: '8px' }}>
                {t('habit_menit')}
              </span>
            </div>
            <span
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
              <span class="label-medium" style={{ opacity: 0.6, marginTop: '8px' }}>
                {t('habit_detik')}
              </span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-text" onClick={() => closeTimeInputModal(false)}>
              {t('btn_cancel')}
            </button>
            <button type="button" class="btn btn-filled" style={SAVE_BTN_STYLE} onClick={() => applyTimeInputModal()}>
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
