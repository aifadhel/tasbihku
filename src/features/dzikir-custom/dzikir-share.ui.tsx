import type { JSX } from 'preact';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { shareModalState } from './dzikir-custom.store.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import {
  backToReceiveInput,
  closeReceiveDzikirModal,
  closeShareDzikirModal,
  confirmSaveReceivedDzikir,
  copyShareCode,
  copyShareLink,
  handleSharedDzikirDeepLink as handleDeepLinkLogic,
  openReceiveDzikirModal as openReceiveLogic,
  previewDzikirFromInput,
  shareCustomDzikir as shareLogic
} from './dzikir-share.logic.js';

export {
  backToReceiveInput,
  closeReceiveDzikirModal,
  closeShareDzikirModal,
  confirmSaveReceivedDzikir,
  copyShareCode,
  copyShareLink,
  previewDzikirFromInput
};

const CLOSE_ICON_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
const LINK_INPUT_STYLE = {
  flexGrow: 1,
  padding: '10px 12px',
  fontFamily: 'inherit',
  fontSize: '0.85rem',
  borderRadius: '8px',
  boxSizing: 'border-box' as const
};
const CODE_AREA_STYLE = {
  width: '100%',
  padding: '10px 12px',
  fontFamily: 'monospace',
  fontSize: '0.8rem',
  marginBottom: '16px',
  borderRadius: '8px',
  resize: 'none' as const,
  boxSizing: 'border-box' as const
};

export function DzikirShareModalsView(): JSX.Element {
  void stateSignals.language.value;
  const share = shareModalState.value;

  return (
    <>
      <div
        id="share-dzikir-modal"
        class={`m3-modal-overlay${share.open ? ' active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dzikir-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            e.stopPropagation();
            closeShareDzikirModal(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closeShareDzikirModal(false);
          }
        }}
      >
        <div class="modal-box" style={{ maxWidth: '420px', width: '92%' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <h3 class="modal-title" id="share-dzikir-modal-title" style={{ margin: 0, fontSize: '1.25rem' }}>
              {share.title ? `${t('share_dzikir_title')}: ${share.title}` : t('share_dzikir_title')}
            </h3>
            <button
              type="button"
              class="btn btn-icon"
              aria-label={t('btn_close')}
              style={{ background: 'transparent' }}
              onClick={() => closeShareDzikirModal(false)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={CLOSE_ICON_PATH} />
              </svg>
            </button>
          </div>
          <p class="body-medium text-sub" style={{ marginBottom: '16px' }}>
            {t('share_dzikir_desc')}
          </p>

          <label class="label-large" for="share-link-input" style={{ display: 'block', marginBottom: '6px' }}>
            {t('share_link_label')}
          </label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              type="text"
              id="share-link-input"
              readOnly
              value={share.url}
              style={LINK_INPUT_STYLE}
              onClick={(e) => (e.currentTarget as HTMLInputElement).select()}
            />
            <button
              type="button"
              class="btn btn-filled"
              style={{ width: 'auto', padding: '0 16px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
              onClick={() => void copyShareLink()}
            >
              {t('btn_copy_link')}
            </button>
          </div>

          <label class="label-large" for="share-code-input" style={{ display: 'block', marginBottom: '6px' }}>
            {t('share_code_label')}
          </label>
          <textarea
            id="share-code-input"
            readOnly
            rows={3}
            value={share.code}
            style={CODE_AREA_STYLE}
            onClick={(e) => (e.currentTarget as HTMLTextAreaElement).select()}
          />

          <div class="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              class="btn btn-filled"
              style={{ width: 'auto', padding: '0 20px', fontSize: '0.9rem' }}
              onClick={() => void copyShareCode()}
            >
              {t('btn_copy_code')}
            </button>
            <button type="button" class="btn btn-text" onClick={() => closeShareDzikirModal(false)}>
              {t('btn_close')}
            </button>
          </div>
        </div>
      </div>

      <DzikirReceiveModalView />
    </>
  );
}

let slotRegistered = false;

export function mountDzikirShareModals(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal', () => <DzikirShareModalsView />, 40);
}

export async function shareCustomDzikir(id: string | number): Promise<void> {
  mountDzikirShareModals();
  await shareLogic(id);
}

export function openReceiveDzikirModal(): void {
  mountDzikirShareModals();
  openReceiveLogic();
}

export function handleSharedDzikirDeepLink(token: string): boolean {
  mountDzikirShareModals();
  return handleDeepLinkLogic(token);
}
