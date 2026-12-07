import './dzikir-modals.css';
import './dzikir-receive.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerTranslations, t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import receiveI18n from './dzikir-receive.i18n.json';
import * as recvLogic from './dzikir-receive.logic.js';
import { DzikirReceivePreviewView } from './dzikir-receive-preview.ui.js';
import { DzikirReceiveScannerPanel } from './dzikir-receive-scanner.ui.js';
import { type ReceiveInputTab, receiveModalState } from './dzikir-share.store.js';

registerTranslations(receiveI18n);

const CLOSE_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
const TABS: readonly ReceiveInputTab[] = ['image', 'camera', 'link'];

export function DzikirReceiveModalView(): JSX.Element {
  const lang = stateSignals.language.value === 'en' ? 'en' : 'id';
  const recv = receiveModalState.value;
  const recvInputRef = useRef<HTMLTextAreaElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (recv.open && !wasOpenRef.current) {
      lastFocusRef.current = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
      if (recv.view === 'input' && recv.activeTab === 'link') recvInputRef.current?.focus?.();
      else closeBtnRef.current?.focus?.();
    } else if (!recv.open && wasOpenRef.current) {
      lastFocusRef.current?.focus?.({ preventScroll: true });
      lastFocusRef.current = null;
    }
    wasOpenRef.current = recv.open;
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

  return (
    <div
      id="receive-dzikir-modal"
      class={`m3-modal-overlay${recv.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="receive-dzikir-modal-title"
      {...recvLogic.modalOverlayHandlers(() => recvLogic.closeReceiveDzikirModal(false))}
    >
      <div class="modal-box m3-sheet-dialog dzikir-recv-box">
        <div class="dzikir-modal-head">
          <h3 id="receive-dzikir-modal-title" class="modal-title dzikir-modal-head-title">
            {t('receive_dzikir_title')}
          </h3>
          <button
            ref={closeBtnRef}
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

        <DzikirReceivePreviewView recv={recv} lang={lang} />
      </div>
    </div>
  );
}
