import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { applyNumberInputModal, closeNumberInputModal } from './tasbih-counter.logic.js';
import { numberModalState } from './tasbih-counter.store.js';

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
  const numInputRef = useRef<HTMLInputElement | null>(null);
  useModalInitialFocus(numModal.open, numInputRef, true);

  return (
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
  );
}

let slotRegistered = false;

export function mountTasbihModals(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal', () => <TasbihModalsView />, 10);
}
