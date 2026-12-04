import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';
import type { ShareModalState } from './dzikir-custom.store.js';
import * as shareLogic from './dzikir-share.logic.js';
import { copyShareCaption, sendFullDhikr, shareAllCardPages } from './dzikir-share-actions.js';

const arrowSvg = (id: string): JSX.Element => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <use href={id} />
  </svg>
);

export function DzikirShareControls({
  share,
  canShareFiles
}: {
  share: ShareModalState;
  canShareFiles: boolean;
}): JSX.Element {
  return (
    <>
      {share.totalPages > 1 && (
        <>
          <div class="dzikir-share-pager">
            <button
              type="button"
              class="btn btn-icon"
              aria-label={t('share_prev_page')}
              disabled={share.pageIndex <= 0 || share.rendering || share.sharingAll}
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
              disabled={share.pageIndex >= share.totalPages - 1 || share.rendering || share.sharingAll}
              onClick={() => shareLogic.stepSharePage(1)}
            >
              {arrowSvg('#icon-33')}
            </button>
          </div>

          {share.canQrFitAll && (
            <fieldset class="dzikir-share-scope" aria-label={t('share_qr_scope_label')}>
              <button
                type="button"
                class="dzikir-share-scope-btn"
                aria-pressed={share.qrScope === 'auto'}
                disabled={share.rendering || share.sharingAll}
                onClick={() => shareLogic.setShareQrScope('auto')}
              >
                {t('share_qr_scope_all')}
              </button>
              <button
                type="button"
                class="dzikir-share-scope-btn"
                aria-pressed={share.qrScope === 'page'}
                disabled={share.rendering || share.sharingAll}
                onClick={() => shareLogic.setShareQrScope('page')}
              >
                {t('share_qr_scope_page')}
              </button>
            </fieldset>
          )}
        </>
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
          disabled={!share.cardBlob || share.rendering || share.sharingAll}
          onClick={() => void shareLogic.shareCardImage()}
        >
          {t(canShareFiles ? 'btn_share_image' : 'btn_download_png')}
        </button>
        <button
          type="button"
          class="btn btn-tonal"
          disabled={!share.url || share.sharingAll}
          onClick={() => void sendFullDhikr()}
        >
          {t('btn_send_full_dhikr')}
        </button>
      </div>

      <div class="dzikir-share-actions dzikir-share-utils">
        <button
          type="button"
          class="btn btn-tonal"
          disabled={share.itemId === null || share.rendering || share.sharingAll}
          onClick={() => void copyShareCaption()}
        >
          {t('btn_copy_caption')}
        </button>
        {share.totalPages > 1 && canShareFiles && (
          <button
            type="button"
            class="btn btn-tonal"
            disabled={share.rendering || share.sharingAll}
            onClick={() => void shareAllCardPages()}
          >
            {share.sharingAll ? t('share_all_rendering') : t('btn_share_all_pages', { total: share.totalPages })}
          </button>
        )}
      </div>

      <details class="dzikir-share-advanced">
        <summary>{t('share_advanced_toggle')}</summary>
        <div class="dzikir-share-adv-body">
          {canShareFiles && (
            <button
              type="button"
              class="btn btn-tonal dzikir-share-adv-dl"
              disabled={!share.cardBlob || share.rendering || share.sharingAll}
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
    </>
  );
}
