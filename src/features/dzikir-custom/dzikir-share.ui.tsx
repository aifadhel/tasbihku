import './dzikir-share.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { CARD_FORMATS } from './dzikir-card-presets.js';
import * as recvLogic from './dzikir-receive.logic.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import * as shareLogic from './dzikir-share.logic.js';
import { shareModalState } from './dzikir-share.store.js';
import { DzikirShareControls, DzikirSharePrimaryActions } from './dzikir-share-controls.ui.js';

const CLOSE_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';

export function DzikirShareModalsView(): JSX.Element {
  void stateSignals.language.value;
  const share = shareModalState.value;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const canShareFiles = shareLogic.canShareCardFiles();
  const scope = shareLogic.cardImportLabel(share.qrMode, share.pageIndex + 1, share.totalPages);

  useEffect(() => {
    if (share.open && !wasOpenRef.current) {
      lastFocusRef.current = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
      closeBtnRef.current?.focus?.();
    } else if (!share.open && wasOpenRef.current) {
      lastFocusRef.current?.focus?.({ preventScroll: true });
      lastFocusRef.current = null;
    }
    wasOpenRef.current = share.open;
  }, [share.open]);

  return (
    <>
      <div
        id="share-dzikir-modal"
        class={`m3-modal-overlay${share.open ? ' active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dzikir-modal-title"
        {...recvLogic.modalOverlayHandlers(() => shareLogic.closeShareDzikirModal(false))}
      >
        <div class="modal-box m3-sheet-dialog dzikir-share-box">
          <div class="dzikir-share-body">
            <div class="dzikir-modal-head">
              <h3 class="modal-title dzikir-modal-head-title" id="share-dzikir-modal-title">
                {share.title || t('share_dzikir_title')}
              </h3>
              <button
                ref={closeBtnRef}
                type="button"
                class="btn btn-icon dzikir-modal-close"
                aria-label={t('btn_close')}
                onClick={() => shareLogic.closeShareDzikirModal(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={CLOSE_PATH} />
                </svg>
              </button>
            </div>
            <div class="dzikir-share-stage" data-format={share.format} aria-live="polite">
              {share.rendering && <div class="dzikir-share-state">{t('share_card_loading')}</div>}
              {!share.rendering && share.error && (
                <div class="dzikir-share-state" role="alert">
                  <span>{share.error}</span>
                  <button type="button" class="btn btn-tonal" onClick={() => shareLogic.retryShareCardRender()}>
                    {t('share_card_retry')}
                  </button>
                </div>
              )}
              {!share.rendering && !share.error && share.previewUrl && (
                <img
                  src={share.previewUrl}
                  width={1080}
                  height={CARD_FORMATS[share.format].height}
                  alt={t('share_card_alt', { title: share.title, scope })}
                  class="dzikir-share-preview-img"
                />
              )}
            </div>

            <DzikirShareControls share={share} canShareFiles={canShareFiles} />
          </div>
          <DzikirSharePrimaryActions share={share} canShareFiles={canShareFiles} />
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
