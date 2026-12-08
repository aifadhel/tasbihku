import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { applyNumberInputModal, closeNumberInputModal } from './tasbih-counter.logic.js';
import { numberModalState, timeModalState } from './tasbih-counter.store.js';
import { applyTimeInputModal, closeTimeInputModal } from './tasbih-counter.timers.js';

function useModalInitialFocus(open: boolean, focusRef: { current: HTMLInputElement | null }, selectAll = false): void {
  useEffect(() => {
    if (!open || !focusRef.current) return;
    focusRef.current.focus?.();
    if (selectAll) focusRef.current.select?.();
  }, [open, focusRef, selectAll]);
}

export function TasbihModalsView(): JSX.Element {
  void stateSignals.language.value;
  const numModal = numberModalState.value;
  const timeModal = timeModalState.value;
  const numInputRef = useRef<HTMLInputElement | null>(null);
  const timeInputRef = useRef<HTMLInputElement | null>(null);
  useModalInitialFocus(numModal.open, numInputRef, true);
  useModalInitialFocus(timeModal.open, timeInputRef, false);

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
        <div class="modal-box m3-sheet-dialog tasbih-num-modal-box">
          <h3 class="modal-title tasbih-modal-title" id="number-input-title">
            {numModal.title || t('habit_input_angka')}
          </h3>
          <p
            id="number-input-desc"
            class="body-small tasbih-modal-desc"
            style={{ display: numModal.desc ? 'block' : 'none' }}
          >
            {numModal.desc}
          </p>
          <div class="tasbih-num-input-wrap">
            <input
              ref={numInputRef}
              type="number"
              inputMode="numeric"
              id="number-input-value"
              class="tasbih-num-input"
              aria-labelledby="number-input-title"
              aria-describedby={numModal.desc ? 'number-input-desc' : undefined}
              data-autofocus="true"
              value={numModal.value}
              onInput={(e) => {
                numberModalState.value = { ...numModal, value: (e.currentTarget as HTMLInputElement).value };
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
        <div class="modal-box m3-sheet-dialog">
          <h3 id="time-input-title" class="modal-title tasbih-modal-title">
            {t('habit_atur_waktu_timer')}
          </h3>
          <div class="tasbih-time-fields">
            <div class="tasbih-time-field">
              <label for="time-input-m" class="label-medium">
                {t('habit_menit')}
              </label>
              <input
                ref={timeInputRef}
                type="number"
                inputMode="numeric"
                id="time-input-m"
                data-autofocus="true"
                min={0}
                max={999}
                value={timeModal.minutes}
                onInput={(e) => {
                  timeModalState.value = {
                    ...timeModalState.value,
                    minutes: (e.currentTarget as HTMLInputElement).value
                  };
                }}
                onKeyDown={onTimeEnter}
              />
            </div>
            <span class="tasbih-time-separator" aria-hidden="true">
              :
            </span>
            <div class="tasbih-time-field">
              <label for="time-input-s" class="label-medium">
                {t('habit_detik')}
              </label>
              <input
                type="number"
                inputMode="numeric"
                id="time-input-s"
                min={0}
                max={59}
                value={timeModal.seconds}
                onInput={(e) => {
                  timeModalState.value = {
                    ...timeModalState.value,
                    seconds: (e.currentTarget as HTMLInputElement).value
                  };
                }}
                onKeyDown={onTimeEnter}
              />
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
