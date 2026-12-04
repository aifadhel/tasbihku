import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { closeModal, confirmActiveModal } from './router-nav.js';
import { modalState } from './settings-shell.store.js';

export function SettingsModalView(): JSX.Element {
  void stateSignals.language.value;
  const modal = modalState.value;
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (modal.open) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      confirmRef.current?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [modal.open]);

  return (
    <div
      id="modal-overlay"
      class={`m3-modal-overlay${modal.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby="modal-message"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          closeModal(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeModal(false);
        }
      }}
    >
      <div class="modal-box">
        <h3 class="modal-title" id="modal-title">
          {modal.title || t('modal_confirm_title')}
        </h3>
        <p class="modal-text" id="modal-message">
          {modal.message || t('modal_confirm_msg')}
        </p>
        <div class="modal-actions">
          {!modal.isAlert && (
            <button type="button" class="btn btn-text" onClick={() => closeModal(false)}>
              {t('btn_cancel')}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            class="btn btn-filled"
            id="modal-btn-yes"
            onClick={() => confirmActiveModal()}
          >
            {modal.isAlert ? t('modal_ok') : t('modal_yes')}
          </button>
        </div>
      </div>
    </div>
  );
}

let slotRegistered = false;

export function mountSettingsModal(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal-top', () => <SettingsModalView />, 100);
}
