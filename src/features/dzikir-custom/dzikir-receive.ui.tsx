import './dzikir-modals.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { receiveModalState } from './dzikir-custom.store.js';
import {
  backToReceiveInput,
  closeReceiveDzikirModal,
  confirmSaveReceivedDzikir,
  previewDzikirFromInput
} from './dzikir-share.logic.js';

const CLOSE_PATH =
  'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';

export function DzikirReceiveModalView(): JSX.Element {
  const lang = stateSignals.language.value === 'en' ? 'en' : 'id';
  const recv = receiveModalState.value;
  const recvInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (recv.open && recv.view === 'input' && recvInputRef.current) {
      recvInputRef.current.focus();
    }
  }, [recv.open, recv.view]);

  const totalTarget = recv.pending ? recv.pending.pages.reduce((acc, p) => acc + (p.target || 0), 0) : 0;

  return (
    <div
      id="receive-dzikir-modal"
      class={`m3-modal-overlay${recv.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="receive-dzikir-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          closeReceiveDzikirModal(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeReceiveDzikirModal(false);
        }
      }}
    >
      <div class="modal-box dzikir-recv-box">
        <div class="dzikir-recv-head">
          <h3 id="receive-dzikir-modal-title" class="modal-title" style={{ margin: 0, fontSize: '1.25rem' }}>
            {t('receive_dzikir_title')}
          </h3>
          <button
            type="button"
            class="btn btn-icon"
            aria-label={t('btn_close')}
            style={{ background: 'transparent' }}
            onClick={() => closeReceiveDzikirModal(false)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={CLOSE_PATH} />
            </svg>
          </button>
        </div>

        <div id="receive-modal-input-view" style={{ display: recv.view === 'input' ? 'block' : 'none' }}>
          <p class="body-medium text-sub" style={{ marginBottom: '16px' }}>
            {t('receive_dzikir_desc')}
          </p>
          <textarea
            ref={recvInputRef}
            id="receive-dzikir-input"
            class="dzikir-recv-input"
            value={recv.inputText}
            placeholder={t('receive_input_placeholder')}
            aria-label={t('receive_input_placeholder')}
            rows={4}
            onInput={(e) => {
              receiveModalState.value = {
                ...receiveModalState.value,
                inputText: (e.currentTarget as HTMLTextAreaElement).value
              };
            }}
          />
          <div class="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" class="btn btn-text" onClick={() => closeReceiveDzikirModal(false)}>
              {t('btn_cancel')}
            </button>
            <button
              type="button"
              class="btn btn-filled"
              style={{ width: 'auto', padding: '0 24px' }}
              onClick={() => previewDzikirFromInput()}
            >
              {t('btn_preview_dzikir')}
            </button>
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
                </div>
              );
            })}
          </div>

          <div class="modal-actions dzikir-recv-actions">
            <button type="button" class="btn btn-text" onClick={() => backToReceiveInput()}>
              {t('btn_cancel')}
            </button>
            <button type="button" class="btn btn-filled dzikir-recv-save" onClick={() => confirmSaveReceivedDzikir()}>
              {t('btn_save_received_dzikir')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
