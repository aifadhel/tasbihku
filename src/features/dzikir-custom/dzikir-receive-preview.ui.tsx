import type { JSX } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import * as recvLogic from './dzikir-receive.logic.js';
import { computeAppendPlan } from './dzikir-receive-merge.js';
import type { ReceiveModalState } from './dzikir-share.store.js';

export function DzikirReceivePreviewView({ recv, lang }: { recv: ReceiveModalState; lang: 'id' | 'en' }): JSX.Element {
  const previewRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (recv.view === 'preview' && previewRef.current) previewRef.current.scrollTop = 0;
  }, [recv.view, recv.pending]);

  const totalTarget = recv.pending ? recv.pending.pages.reduce((acc, p) => acc + (p.target || 0), 0) : 0;
  const existingList = state.customList ?? [];
  const targetItem =
    existingList.find((item) => String(item.id) === String(recv.appendTargetId)) ?? existingList[0] ?? null;
  const plan = recv.pending && targetItem ? computeAppendPlan(targetItem, recv.pending) : null;
  const autoExpandAppend = recv.duplicateId !== null || (recv.pending?.pages.length ?? 0) === 1;

  const appendStatusKey = plan
    ? plan.capped
      ? 'receive_append_limit'
      : plan.addPages.length === 0
        ? 'receive_append_all_dup'
        : plan.skippedCount > 0
          ? 'receive_append_skipped'
          : 'receive_append_ready'
    : '';

  const appendBody = plan ? (
    <>
      <div class="dzikir-recv-append-row">
        <select
          id="receive-append-target"
          class="dzikir-recv-select"
          aria-label={t('receive_append_label')}
          value={String(targetItem?.id ?? '')}
          onChange={(e) => recvLogic.setAppendTargetId(e.currentTarget.value)}
        >
          {existingList.map((item) => (
            <option key={String(item.id)} value={String(item.id)}>
              {t('receive_append_option', {
                name: getLocalizedText(item.name, lang) || '-',
                pages: item.pages?.length ?? 0
              })}
            </option>
          ))}
        </select>
        <button
          type="button"
          class="btn btn-tonal dzikir-recv-append-btn"
          disabled={plan.addPages.length === 0 || plan.capped}
          onClick={() => recvLogic.confirmAppendReceivedDzikir()}
        >
          {t('btn_append_received_dzikir', { added: plan.addPages.length })}
        </button>
      </div>
      <p class="dzikir-recv-append-hint" role="status">
        {t(appendStatusKey, { added: plan.addPages.length, skipped: plan.skippedCount })}
      </p>
    </>
  ) : null;

  return (
    <div id="receive-modal-preview-view" class="dzikir-recv-preview" hidden={recv.view !== 'preview'}>
      <section ref={previewRef} class="dzikir-recv-preview-body" aria-labelledby="receive-preview-label">
        <div class="dzikir-recv-summary">
          <div class="dzikir-recv-title-row">
            <div id="receive-preview-name" class="dzikir-recv-name" tabIndex={-1}>
              {recv.pending?.name ?? '-'}
            </div>
            <button
              type="button"
              class="btn btn-icon dzikir-recv-rename-btn"
              aria-label={t('receive_rename_toggle')}
              aria-expanded={recv.renaming}
              onClick={() => recvLogic.toggleReceiveRenaming()}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <use href="#icon-11" />
              </svg>
            </button>
          </div>
          <div id="receive-preview-subtitle" class="dzikir-recv-sub">
            {recv.pending
              ? t('receive_preview_subtitle', { pages: recv.pending.pages.length, target: totalTarget })
              : '-'}
          </div>
          {recv.renaming && (
            <div class="dzikir-recv-rename-panel">
              <label class="dzikir-share-field-label" for="receive-rename-input">
                {t('receive_rename_label')}
              </label>
              <input
                id="receive-rename-input"
                type="text"
                maxLength={100}
                value={recv.customName}
                aria-describedby="receive-rename-hint"
                onInput={(e) => recvLogic.setReceiveCustomName(e.currentTarget.value)}
              />
              <span id="receive-rename-hint" class="dzikir-recv-append-hint">
                {t('receive_rename_hint')}
              </span>
            </div>
          )}
        </div>

        {recv.batchNotice && (
          <p class="dzikir-recv-note" role="status">
            {recv.batchNotice}
          </p>
        )}

        <div id="receive-preview-label" class="label-medium text-sub" style={{ marginBottom: '8px' }}>
          {t('receive_preview_title')}
        </div>
        <div id="receive-preview-list" class="dzikir-recv-list">
          {(recv.pending?.pages ?? []).map((p, idx) => {
            const transText = getLocalizedText(p.translation, lang);
            const refText = getLocalizedText(p.reference, lang);
            return (
              <div key={`${idx}-${p.target}`} class="dzikir-recv-card">
                <div class="dzikir-recv-card-head">
                  <span>{`#${idx + 1}`}</span>
                  <span>{`${p.target}x`}</span>
                </div>
                {p.arabic && (
                  <div lang="ar" dir="rtl" class="dzikir-recv-arabic">
                    {p.arabic}
                  </div>
                )}
                {p.latin && <div class="dzikir-recv-latin">{p.latin}</div>}
                {transText && <div class="dzikir-recv-trans">{transText}</div>}
                {refText && <div class="dzikir-recv-ref">{t('receive_preview_reference', { ref: refText })}</div>}
              </div>
            );
          })}
        </div>

        {recv.duplicateId !== null && (
          <p class="dzikir-recv-note" role="status">
            {t('receive_duplicate_notice', { name: recv.duplicateName })}
          </p>
        )}

        {plan &&
          (autoExpandAppend ? (
            <div class="dzikir-recv-append">
              <label class="dzikir-share-field-label" for="receive-append-target">
                {t('receive_append_label')}
              </label>
              {appendBody}
            </div>
          ) : (
            <details class="dzikir-recv-append">
              <summary>{t('receive_append_toggle')}</summary>
              {appendBody}
            </details>
          ))}
      </section>

      <div class="modal-actions dzikir-recv-actions">
        <button type="button" class="btn btn-text" onClick={() => recvLogic.backToReceiveInput()}>
          {t('btn_cancel')}
        </button>
        {recv.duplicateId !== null && (
          <button type="button" class="btn btn-tonal" onClick={() => recvLogic.confirmSaveReceivedDzikir('replace')}>
            {t('btn_replace_received_dzikir')}
          </button>
        )}
        <button
          type="button"
          class="btn btn-filled dzikir-recv-save"
          onClick={() => recvLogic.confirmSaveReceivedDzikir('new')}
        >
          {t(recv.duplicateId !== null ? 'btn_save_new_dzikir' : 'btn_save_received_dzikir')}
        </button>
      </div>
    </div>
  );
}
