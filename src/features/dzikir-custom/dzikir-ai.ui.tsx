import './dzikir-ai.css';

import type { JSX } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import {
  acceptAiResponse,
  closeAiDzikirModal,
  copyAiPrompt,
  openAiDzikirModal as openAiLogic,
  updateAiPromptPreview
} from './dzikir-ai.logic.js';
import { aiModalState } from './dzikir-custom.store.js';

export { acceptAiResponse, closeAiDzikirModal, copyAiPrompt, updateAiPromptPreview };

export function DzikirAiModalView(): JSX.Element {
  void stateSignals.language.value;
  const ai = aiModalState.value;
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const reqRef = useRef<HTMLInputElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useLayoutEffect(() => {
    if (!ai.open) {
      prevFocusRef.current?.focus?.();
      prevFocusRef.current = null;
      return;
    }
    prevFocusRef.current =
      typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    const reqEl = reqRef.current;
    if (reqEl && typeof reqEl.focus === 'function') {
      try {
        reqEl.focus({ preventScroll: true });
      } catch (_) {
        reqEl.focus();
      }
    }
  }, [ai.open, ai.openSeq]);

  const feedbackCls = ai.feedback
    ? `ai-feedback-banner ${ai.feedbackTone === 'success' ? 'is-success' : 'is-error'}`
    : 'ai-feedback-banner';

  return (
    <div
      id="ai-dzikir-modal"
      class={`m3-modal-overlay${ai.open ? ' active' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-dzikir-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          closeAiDzikirModal(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeAiDzikirModal(false);
        }
      }}
    >
      <div class="modal-box m3-sheet-dialog ai-modal-box">
        <div class="ai-modal-header">
          <h3 class="modal-title" id="ai-dzikir-modal-title">
            {t('ai_modal_title')}
          </h3>
          <button
            type="button"
            class="btn btn-icon ai-modal-close"
            aria-label={t('btn_close')}
            onClick={() => closeAiDzikirModal(false)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
        <p class="ai-modal-desc">{t('ai_modal_desc')}</p>
        <div ref={bodyRef} class="ai-modal-body">
          <div class="ai-row-between">
            <label for="ai-dhikr-request" class="label-large">
              {t('ai_request_label')}
            </label>
            <select
              id="ai-dhikr-lang"
              class="ai-lang-select"
              aria-label={t('ai_request_label')}
              value={ai.lang}
              onChange={(e) =>
                updateAiPromptPreview(undefined, (e.currentTarget as HTMLSelectElement).value === 'en' ? 'en' : 'id')
              }
            >
              <option value="id">{t('ai_prompt_lang_id')}</option>
              <option value="en">{t('ai_prompt_lang_en')}</option>
            </select>
          </div>
          <input
            ref={reqRef}
            type="text"
            id="ai-dhikr-request"
            value={ai.request}
            placeholder={t('ai_request_placeholder')}
            autoComplete="off"
            onInput={(e) => updateAiPromptPreview((e.currentTarget as HTMLInputElement).value)}
          />
          <label for="ai-dhikr-prompt-preview" class="label-medium text-sub">
            {t('ai_prompt_label')}
          </label>
          <textarea
            id="ai-dhikr-prompt-preview"
            class="ai-prompt-preview"
            readOnly
            rows={5}
            value={ai.promptPreview}
            placeholder={t('ai_prompt_placeholder')}
            onClick={(e) => (e.currentTarget as HTMLTextAreaElement).select()}
          />
          <button
            type="button"
            id="ai-copy-prompt-btn"
            class="btn btn-tonal ai-copy-btn"
            onClick={() => void copyAiPrompt()}
          >
            {t('ai_btn_copy_prompt')}
          </button>
          <div class="ai-divider" />
          <label for="ai-dhikr-response-input" class="label-large">
            {t('ai_response_label')}
          </label>
          <textarea
            id="ai-dhikr-response-input"
            class="ai-response-input"
            rows={4}
            value={ai.responseText}
            placeholder={t('ai_response_placeholder')}
            onInput={(e) => {
              aiModalState.value = {
                ...aiModalState.value,
                responseText: (e.currentTarget as HTMLTextAreaElement).value
              };
            }}
          />
          <div id="ai-dhikr-feedback" class={feedbackCls} role="alert" hidden={!ai.feedback}>
            {ai.feedback}
          </div>
        </div>
        <div class="modal-actions ai-modal-actions">
          <button type="button" class="btn btn-text" onClick={() => closeAiDzikirModal(false)}>
            {t('btn_cancel')}
          </button>
          <button
            type="button"
            id="ai-accept-btn"
            class="btn btn-filled ai-accept-btn"
            onClick={() => void acceptAiResponse()}
          >
            {t('ai_btn_accept')}
          </button>
        </div>
      </div>
    </div>
  );
}

let slotRegistered = false;

export function mountDzikirAiModal(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal', () => <DzikirAiModalView />, 50);
}

export function openAiDzikirModal(): void {
  mountDzikirAiModal();
  openAiLogic();
}
