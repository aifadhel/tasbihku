import './dzikir-modals.css';
import './dzikir-share.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { type ReceiveInputTab, receiveModalState } from './dzikir-custom.store.js';
import * as recvLogic from './dzikir-receive.logic.js';
import { DzikirReceiveScannerPanel } from './dzikir-receive-scanner.ui.js';

const CLOSE_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
const TABS: readonly ReceiveInputTab[] = ['image', 'camera', 'link'];

export function DzikirReceiveModalView(): JSX.Element {
  const lang = stateSignals.language.value === 'en' ? 'en' : 'id';
  const recv = receiveModalState.value;
  const recvInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (recv.open && recv.view === 'input' && recv.activeTab === 'link') recvInputRef.current?.focus();
  }, [recv.open, recv.view, recv.activeTab]);

  const handleTabKeyDown = (e: KeyboardEvent, idx: number): void => {
    const keyMap: Record<string, number> = {
      ArrowRight: (idx + 1) % 3,
      ArrowLeft: (idx + 2) % 3,
      Home: 0,
      End: 2
    };
    const nextTab = TABS[keyMap[e.key] ?? -1];
    if (!nextTab) return;
    e.preventDefault();
    recvLogic.setReceiveTab(nextTab);
    document.getElementById(`recv-tab-${nextTab}`)?.focus();
  };

  const totalTarget = recv.pending ? recv.pending.pages.reduce((acc, p) => acc + (p.target || 0), 0) : 0;

  return (
    <div
      id="receive-dzikir-modal"
      class={`m3-modal-overlay${recv.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="receive-dzikir-modal-title"
      {...recvLogic.modalOverlayHandlers(() => recvLogic.closeReceiveDzikirModal(false))}
    >
      <div class="modal-box dzikir-recv-box">
        <div class="dzikir-modal-head">
          <h3 id="receive-dzikir-modal-title" class="modal-title dzikir-modal-head-title">
            {t('receive_dzikir_title')}
          </h3>
          <button
            type="button"
            class="btn btn-icon dzikir-modal-close"
            aria-label={t('btn_close')}
            onClick={() => recvLogic.closeReceiveDzikirModal(false)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={CLOSE_PATH} />
            </svg>
          </button>
        </div>

        <div id="receive-modal-input-view" style={{ display: recv.view === 'input' ? 'block' : 'none' }}>
          <div class="dzikir-recv-tabs" role="tablist" aria-label={t('receive_dzikir_title')}>
            {TABS.map((tab, idx) => (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`recv-tab-${tab}`}
                class="dzikir-recv-tab"
                aria-selected={recv.activeTab === tab}
                aria-controls={`recv-panel-${tab}`}
                tabIndex={recv.activeTab === tab ? 0 : -1}
                onClick={() => recvLogic.setReceiveTab(tab)}
                onKeyDown={(e) => handleTabKeyDown(e as unknown as KeyboardEvent, idx)}
              >
                {t(`receive_tab_${tab}`)}
              </button>
            ))}
          </div>

          <DzikirReceiveScannerPanel recv={recv} />

          <div role="tabpanel" id="recv-panel-link" aria-labelledby="recv-tab-link" hidden={recv.activeTab !== 'link'}>
            <label class="dzikir-share-field-label" for="receive-dzikir-input">
              {t('receive_dzikir_desc')}
            </label>
            <textarea
              ref={recvInputRef}
              id="receive-dzikir-input"
              class="dzikir-recv-input"
              value={recv.inputText}
              placeholder={t('receive_input_placeholder')}
              rows={4}
              onInput={(e) => {
                receiveModalState.value = { ...receiveModalState.value, error: '', inputText: e.currentTarget.value };
              }}
            />
          </div>

          {recv.error && (
            <div class="dzikir-recv-alert" role="alert">
              <span>{recv.error}</span>
            </div>
          )}

          <div class="modal-actions dzikir-recv-footer">
            <button type="button" class="btn btn-text" onClick={() => recvLogic.closeReceiveDzikirModal(false)}>
              {t('btn_cancel')}
            </button>
            {recv.activeTab === 'link' && (
              <button
                type="button"
                class="btn btn-filled dzikir-recv-preview-btn"
                onClick={() => void recvLogic.previewDzikirFromInput()}
              >
                {t('btn_preview_dzikir')}
              </button>
            )}
          </div>
        </div>

        <div
          id="receive-modal-preview-view"
          class="dzikir-recv-preview"
          style={{ display: recv.view === 'preview' ? 'flex' : 'none' }}
        >
          <div class="dzikir-recv-summary">
            <div id="receive-preview-name" class="dzikir-recv-name">
              {recv.pending?.name ?? '-'}
            </div>
            <div id="receive-preview-subtitle" class="dzikir-recv-sub">
              {recv.pending
                ? t('receive_preview_subtitle', { pages: recv.pending.pages.length, target: totalTarget })
                : '-'}
            </div>
          </div>
          <div class="label-medium text-sub" style={{ marginBottom: '8px' }}>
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
                    <div dir="rtl" class="dzikir-recv-arabic">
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
            <p class="dzikir-share-note" role="status">
              {t('receive_duplicate_notice', { name: recv.duplicateName })}
            </p>
          )}
          <div class="modal-actions dzikir-recv-actions">
            <button type="button" class="btn btn-text" onClick={() => recvLogic.backToReceiveInput()}>
              {t('btn_cancel')}
            </button>
            {recv.duplicateId !== null && (
              <button
                type="button"
                class="btn btn-tonal"
                onClick={() => recvLogic.confirmSaveReceivedDzikir('replace')}
              >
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
      </div>
    </div>
  );
}
