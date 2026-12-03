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

const NAME_INPUT_STYLE = {
  width: '100%',
  background: 'var(--md-sys-color-surface-container)',
  border: 'none',
  color: 'var(--md-sys-color-on-background)',
  padding: '12px',
  borderRadius: '8px',
  marginBottom: '24px',
  fontFamily: 'inherit',
  fontSize: '1rem'
};

export function DzikirEditorView(): JSX.Element {
  const appLang: 'id' | 'en' = stateSignals.language.value === 'en' ? 'en' : 'id';
  const { type, session } = editorState.value;
  const isCustomOrNew = type === 'custom' || type === 'new';

  return (
    <>
      <div class="top-bar">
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
          class="btn btn-icon"
          id="editor-btn-restore"
          style={{ display: !isCustomOrNew && type ? 'inline-flex' : 'none', color: 'var(--md-sys-color-error)' }}
          aria-label={t('editor_btn_restore')}
          onClick={() => confirmRestoreGuided()}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <use href="#icon-20" />
          </svg>
        </button>
        <div style={{ width: '48px', display: isCustomOrNew ? 'block' : 'none' }} id="editor-spacer" />
      </div>

      <div style={{ marginTop: '20px' }}>
        <div id="editor-ai-card" class="editor-ai-card" style={{ display: isCustomOrNew ? 'flex' : 'none' }}>
          <div class="editor-ai-card-main">
            <div class="editor-ai-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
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
          value={session?.name ?? ''}
          disabled={!isCustomOrNew}
          placeholder={t('editor_session_placeholder')}
          autoComplete="off"
          style={NAME_INPUT_STYLE}
          onInput={(e) => setEditorSessionName((e.currentTarget as HTMLInputElement).value)}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            padding: '0 8px'
          }}
        >
          <span class="label-large text-sub">{t('editor_pages_label')}</span>
          <div>
            <button
              type="button"
              class="btn btn-text"
              style={{ marginRight: '8px' }}
              onClick={() => dispatch('dzikir:open-library').catch(() => {})}
            >
              {t('editor_btn_library')}
            </button>
            <button type="button" class="btn btn-text" onClick={() => addEditorPage()}>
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

        <div style={{ marginTop: '40px', marginBottom: '40px' }}>
          <button type="button" class="btn btn-filled" style={{ width: '100%' }} onClick={() => saveEditorSession()}>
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
