import './dzikir-editor.css';

import type { JSX } from 'preact';
import { dispatch } from '../../app/command-bus.js';
import { registerSlot } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { editorState } from './dzikir-custom.store.js';
import {
  addEditorPage,
  confirmRestoreGuided,
  openEditor as openEditorLogic,
  saveEditorSession,
  setEditorSessionName
} from './dzikir-editor.logic.js';
import { EditorPageCard } from './dzikir-editor-card.ui.js';

export { addEditorPage, confirmRestoreGuided, saveEditorSession };

export function DzikirEditorView(): JSX.Element {
  const appLang: 'id' | 'en' = stateSignals.language.value === 'en' ? 'en' : 'id';
  const { type, session } = editorState.value;
  const isCustomOrNew = type === 'custom' || type === 'new';

  function addAndRevealPage(): void {
    addEditorPage();
    requestAnimationFrame(() => {
      const title = document.querySelector<HTMLElement>('#editor-pages-container > :last-child .editor-card-title');
      if (!title) return;
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'nearest' });
    });
  }

  return (
    <>
      <header class="top-bar">
        <button
          type="button"
          class="btn btn-icon"
          aria-label={t('menu_title')}
          onClick={() => dispatch('settings:go-back', { fallback: 'page-menu' }).catch(() => {})}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-10" />
          </svg>
        </button>
        <h2 class="title-medium" id="editor-page-title">
          {t('editor_title')}
        </h2>
        <button
          type="button"
          class="btn btn-icon btn-danger"
          id="editor-btn-restore"
          style={{ display: !isCustomOrNew && type ? 'inline-flex' : 'none' }}
          aria-label={t('editor_btn_restore')}
          onClick={() => confirmRestoreGuided()}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-20" />
          </svg>
        </button>
        <div class="top-bar-spacer" style={{ display: isCustomOrNew ? 'block' : 'none' }} id="editor-spacer" />
      </header>

      <div class="editor-shell-body">
        <div id="editor-ai-card" class="editor-ai-card" style={{ display: isCustomOrNew ? 'flex' : 'none' }}>
          <div class="editor-ai-card-main">
            <div class="editor-ai-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <use href="#icon-27" />
              </svg>
            </div>
            <div class="editor-ai-text">
              <span class="editor-ai-title">{t('ai_editor_card_title')}</span>
              <span class="editor-ai-desc">{t('ai_editor_card_desc')}</span>
            </div>
          </div>
          <button type="button" class="m3-btn-action" onClick={() => dispatch('dzikir:open-ai').catch(() => {})}>
            {t('ai_editor_btn_open')}
          </button>
        </div>

        <label
          class="label-large"
          for="editor-input-name"
          style={{ marginLeft: '8px', display: 'block', marginBottom: '8px' }}
        >
          {t('editor_session_name_label')}
        </label>
        <input
          type="text"
          id="editor-input-name"
          class="editor-session-input"
          value={session?.name ?? ''}
          disabled={!isCustomOrNew}
          placeholder={t('editor_session_placeholder')}
          autoComplete="off"
          onInput={(e) => setEditorSessionName((e.currentTarget as HTMLInputElement).value)}
        />

        <div class="editor-pages-bar">
          <span class="label-large text-sub">{t('editor_pages_label')}</span>
          <div class="editor-pages-actions">
            <button
              type="button"
              class="m3-chip-action"
              onClick={() => dispatch('dzikir:open-library').catch(() => {})}
            >
              {t('editor_btn_library')}
            </button>
            <button type="button" class="m3-chip-action" onClick={addAndRevealPage}>
              {t('editor_btn_add')}
            </button>
          </div>
        </div>

        <div id="editor-pages-container">
          {(session?.pages ?? []).map((page, index) => (
            <EditorPageCard
              key={String(page.id)}
              page={page}
              index={index}
              total={session?.pages.length ?? 0}
              appLang={appLang}
            />
          ))}
        </div>

        <div class="editor-save-wrap">
          <button type="button" class="btn btn-filled btn-block" onClick={() => saveEditorSession()}>
            {t('editor_btn_save')}
          </button>
        </div>
      </div>
    </>
  );
}

let slotRegistered = false;

export function mountDzikirEditor(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('editor-view', () => <DzikirEditorView />, 10);
}

export async function openEditor(type: string, id: string | number | null = null): Promise<void> {
  mountDzikirEditor();
  await openEditorLogic(type, id);
}
