import type { JSX } from 'preact';
import { t } from '../../shared/i18n.js';
import * as shareLogic from './dzikir-share.logic.js';
import type { ShareModalState } from './dzikir-share.store.js';
import { canCopyCardImage, copyCardImage, copyShareCaption, sendFullDhikr } from './dzikir-share-actions.js';
import { DzikirShareAdvanced, DzikirShareOpts } from './dzikir-share-advanced.ui.js';

const arrowSvg = (id: string): JSX.Element => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <use href={id} />
  </svg>
);

export function DzikirSharePrimaryActions({
  share,
  canShareFiles
}: {
  share: ShareModalState;
  canShareFiles: boolean;
}): JSX.Element {
  return (
    <div class="dzikir-share-actions dzikir-share-primary">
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
  );
}

export function DzikirShareControls({
  share,
  canShareFiles
}: {
  share: ShareModalState;
  canShareFiles: boolean;
}): JSX.Element {
  const busy = share.rendering || share.sharingAll;
  const canImgCopy = canCopyCardImage();
  const capped = share.totalPages > 10;
  const carouselCount = Math.min(share.totalPages, 10);
  const carouselLabel =
    share.carouselStatus === 'preparing'
      ? t('share_all_progress', { done: share.carouselProgress, total: share.carouselTotal })
      : share.carouselStatus === 'ready'
        ? t('btn_send_ready_cards', { count: share.preparedFiles?.length ?? carouselCount })
        : t(capped ? 'btn_prepare_capped_pages' : 'btn_prepare_all_pages', {
            count: carouselCount,
            total: share.totalPages
          });

  return (
    <>
      <DzikirShareOpts share={share} busy={busy} />

      {share.totalPages > 1 && (
        <>
          <div class="dzikir-share-pager">
            <button
              type="button"
              class="btn btn-icon"
              aria-label={t('share_prev_page')}
              disabled={share.pageIndex <= 0 || busy}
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
              disabled={share.pageIndex >= share.totalPages - 1 || busy}
              onClick={() => shareLogic.stepSharePage(1)}
            >
              {arrowSvg('#icon-33')}
            </button>
          </div>
          {share.canQrFitAll && (
            <fieldset class="dzikir-share-scope">
              <legend class="dzikir-sr-only">{t('share_qr_scope_label')}</legend>
              <button
                type="button"
                class="dzikir-share-scope-btn"
                aria-pressed={share.qrScope === 'auto'}
                disabled={busy}
                onClick={() => shareLogic.setShareQrScope('auto')}
              >
                {t('share_qr_scope_all')}
              </button>
              <button
                type="button"
                class="dzikir-share-scope-btn"
                aria-pressed={share.qrScope === 'page'}
                disabled={busy}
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
      {!share.rendering && !share.error && share.truncated && (
        <p class="dzikir-share-trunc-note" role="status">
          {t(share.format === 'story' ? 'share_truncated_note' : 'share_truncated_story_hint')}
        </p>
      )}

      <div class="dzikir-share-actions dzikir-share-utils">
        <button
          type="button"
          class="btn btn-tonal"
          disabled={share.itemId === null || busy}
          onClick={() => void copyShareCaption()}
        >
          {t('btn_copy_caption')}
        </button>
        {canImgCopy && (
          <button
            type="button"
            class="btn btn-tonal"
            disabled={!share.cardBlob || busy}
            onClick={() => void copyCardImage()}
          >
            {t('btn_copy_image')}
          </button>
        )}
        {share.totalPages > 1 && canShareFiles && (
          <button
            type="button"
            class={`btn ${share.carouselStatus === 'ready' ? 'btn-filled' : 'btn-tonal'}`}
            disabled={share.rendering || share.carouselStatus === 'preparing'}
            onClick={() => shareLogic.triggerCarouselAction()}
          >
            {carouselLabel}
          </button>
        )}
      </div>

      {share.totalPages > 1 &&
        canShareFiles &&
        (share.carouselStatus === 'ready' || share.carouselStatus === 'preparing' || capped) && (
          <p class="dzikir-share-trunc-note" aria-live="polite" role="status">
            {share.carouselStatus === 'ready'
              ? t('share_all_ready_note', { count: share.preparedFiles?.length ?? carouselCount })
              : share.carouselStatus === 'preparing'
                ? t('share_all_progress', { done: share.carouselProgress, total: share.carouselTotal })
                : t('share_all_capped_note', { total: share.totalPages })}
          </p>
        )}

      <DzikirShareAdvanced share={share} canShareFiles={canShareFiles} busy={busy} />
    </>
  );
}
