import type { JSX } from 'preact';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { closeModal, confirmActiveModal } from './router-nav.js';
import { modalState } from './settings-shell.store.js';

const YES_BTN_STYLE = {
  width: 'auto',
  padding: '0 24px',
  background: 'var(--md-sys-color-primary-container)',
  color: 'var(--md-sys-color-on-primary-container)'
};

export function SettingsModalView(): JSX.Element {
  void stateSignals.language.value;
  const modal = modalState.value;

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
            type="button"
            class="btn btn-filled"
            id="modal-btn-yes"
            style={YES_BTN_STYLE}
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
