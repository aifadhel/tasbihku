import './dzikir-share.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { shareModalState } from './dzikir-custom.store.js';
import * as recvLogic from './dzikir-receive.logic.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import * as shareLogic from './dzikir-share.logic.js';
import { sendFullDhikr } from './dzikir-share-actions.js';

const CLOSE_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
const arrowSvg = (id: string): JSX.Element => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <use href={id} />
  </svg>
);

export function DzikirShareModalsView(): JSX.Element {
  void stateSignals.language.value;
  const share = shareModalState.value;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const canShareFiles = shareLogic.canShareCardFiles();
  const scope = shareLogic.cardImportLabel(share.qrMode, share.pageIndex + 1, share.totalPages);

  useEffect(() => {
    if (share.open) closeBtnRef.current?.focus();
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
        <div class="modal-box dzikir-share-box">
          <div class="dzikir-modal-head">
            <h3 class="modal-title dzikir-modal-head-title" id="share-dzikir-modal-title">
              {share.title ? `${t('share_dzikir_title')}: ${share.title}` : t('share_dzikir_title')}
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
          <p class="dzikir-share-sub">{t('share_card_subtitle')}</p>

          <div class="dzikir-share-stage" aria-live="polite">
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
                height={1350}
                alt={t('share_card_alt', { title: share.title, scope })}
                class="dzikir-share-preview-img"
              />
            )}
          </div>

          {share.totalPages > 1 && (
            <div class="dzikir-share-pager">
              <button
                type="button"
                class="btn btn-icon"
                aria-label={t('share_prev_page')}
                disabled={share.pageIndex <= 0 || share.rendering}
                onClick={() => shareLogic.stepSharePage(-1)}
              >
                {arrowSvg('#icon-32')}
              </button>
              <span class="dzikir-share-page-label">
                {t('share_page_indicator', { num: share.pageIndex + 1, total: share.totalPages })}
              </span>
              <button
                type="button"
                class="btn btn-icon"
                aria-label={t('share_next_page')}
                disabled={share.pageIndex >= share.totalPages - 1 || share.rendering}
                onClick={() => shareLogic.stepSharePage(1)}
              >
                {arrowSvg('#icon-33')}
              </button>
            </div>
          )}

          {!share.rendering && !share.error && share.qrMode !== 'full' && (
            <p class="dzikir-share-note" role="status">
              {t(share.qrMode === 'page' ? 'share_card_qr_page_note' : 'share_card_qr_none_note', {
                num: share.pageIndex + 1,
                total: share.totalPages
              })}
            </p>
          )}

          <div class="dzikir-share-actions">
            <button
              type="button"
              class="btn btn-filled"
              disabled={!share.cardBlob || share.rendering}
              onClick={() => void shareLogic.shareCardImage()}
            >
              {t(canShareFiles ? 'btn_share_image' : 'btn_download_png')}
            </button>
            <button type="button" class="btn btn-tonal" disabled={!share.url} onClick={sendFullDhikr}>
              {t('btn_send_full_dhikr')}
            </button>
          </div>

          <details class="dzikir-share-advanced">
            <summary>{t('share_advanced_toggle')}</summary>
            <div class="dzikir-share-adv-body">
              {canShareFiles && (
                <button
                  type="button"
                  class="btn btn-tonal"
                  disabled={!share.cardBlob || share.rendering}
                  onClick={() => shareLogic.downloadShareCardPng()}
                >
                  {t('btn_download_png')}
                </button>
              )}
              <label class="dzikir-share-field-label" for="share-link-input">
                {t('share_link_label')}
              </label>
              <div class="dzikir-share-link-row">
                <input
                  id="share-link-input"
                  type="text"
                  readOnly
                  value={share.url}
                  onClick={(e) => e.currentTarget.select()}
                />
                <button
                  type="button"
                  class="btn btn-tonal dzikir-share-copy-btn"
                  onClick={() => void shareLogic.copyShareLink()}
                >
                  {t('btn_copy_link')}
                </button>
              </div>
              <label class="dzikir-share-field-label" for="share-code-input">
                {t('share_code_label')}
              </label>
              <textarea
                id="share-code-input"
                class="dzikir-share-code-area"
                readOnly
                rows={2}
                value={share.code}
                onClick={(e) => e.currentTarget.select()}
              />
              <button
                type="button"
                class="btn btn-text dzikir-share-text-btn"
                onClick={() => void shareLogic.copyShareCode()}
              >
                {t('btn_copy_code')}
              </button>
            </div>
          </details>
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
