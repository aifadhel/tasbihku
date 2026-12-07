import './dzikir-modals.css';

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { registerSlot } from '../../app/slots.js';
import azkarData from '../../data/azkar.json';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { stateSignals } from '../../shared/store.js';
import { CustomAzkarModalView } from './dzikir-azkar-modal.ui.js';
import { libraryModalState } from './dzikir-custom.store.js';
import {
  type AzkarLibraryEntry,
  addFromLibrary,
  closeCustomAzkarModal,
  closeLibraryModal,
  deleteCustomAzkar,
  filterLibrary,
  openCustomAzkarModal as openCustomAzkarLogic,
  saveCustomAzkar,
  showLibraryModal as showLibraryLogic
} from './dzikir-library.logic.js';

export { closeCustomAzkarModal, closeLibraryModal, filterLibrary, saveCustomAzkar };

function matchesQuery(zkr: AzkarLibraryEntry, title: string, lower: string): boolean {
  if (!lower) return true;
  return (
    title.toLowerCase().includes(lower) ||
    Boolean(zkr.arabic?.toLowerCase().includes(lower)) ||
    Boolean(zkr.latin?.toLowerCase().includes(lower))
  );
}

export function DzikirLibraryModalsView(): JSX.Element {
  const lang = stateSignals.language.value === 'en' ? 'en' : 'id';
  const lib = libraryModalState.value;
  const searchRef = useRef<HTMLInputElement | null>(null);
  const prevFocusRef = useRef<{ focus?: () => void } | null>(null);

  useEffect(() => {
    if (lib.open) {
      prevFocusRef.current =
        typeof document !== 'undefined' ? (document.activeElement as { focus?: () => void } | null) : null;
      searchRef.current?.focus?.();
      return;
    }
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, [lib.open]);

  const customAzkar = (stateSignals.customAzkar.value || []) as unknown as AzkarLibraryEntry[];
  const lower = lib.query.toLowerCase().trim();

  const builtIn = (azkarData as AzkarLibraryEntry[])
    .map((zkr, idx) => ({ zkr, idx, title: getLocalizedText(zkr.name, lang) }))
    .filter(({ zkr, title }) => matchesQuery(zkr, title, lower));
  const customFiltered = customAzkar
    .map((zkr, idx) => ({ zkr, idx, title: getLocalizedText(zkr.name, lang) }))
    .filter(({ zkr, title }) => matchesQuery(zkr, title, lower));

  const pick = (zkr: AzkarLibraryEntry): void => {
    addFromLibrary(zkr);
    closeLibraryModal(false);
  };

  return (
    <>
      <div
        id="library-modal"
        class={`m3-modal-overlay${lib.open ? ' active' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            e.stopPropagation();
            closeLibraryModal(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closeLibraryModal(false);
          }
        }}
      >
        <div class="modal-box m3-sheet-dialog dzikir-lib-box">
          <h3 id="library-modal-title" class="modal-title" style={{ textAlign: 'center', marginBottom: '16px' }}>
            {t('library_title')}
          </h3>
          <button
            type="button"
            class="btn btn-tonal btn-block dzikir-lib-new-btn"
            onClick={() => openCustomAzkarModal()}
          >
            {t('library_btn_new')}
          </button>
          <input
            ref={searchRef}
            type="text"
            id="library-search-input"
            class="dzikir-lib-search"
            value={lib.query}
            placeholder={t('library_search_placeholder')}
            aria-label={t('library_search_placeholder')}
            onInput={(e) => filterLibrary((e.currentTarget as HTMLInputElement).value)}
          />
          <div id="library-list" class="dzikir-lib-list">
            {builtIn.map(({ zkr, idx, title }) => (
              <button key={`b-${idx}`} type="button" class="dzikir-lib-card" onClick={() => pick(zkr)}>
                <div class="dzikir-lib-title">{title}</div>
                <div class="dzikir-lib-arabic" dir="rtl">
                  {zkr.arabic || ''}
                </div>
              </button>
            ))}

            {customFiltered.length > 0 && (
              <>
                <div class="dzikir-lib-divider" />
                <span class="label-large text-sub">{t('custom_azkar_group')}</span>
                {customFiltered.map(({ zkr, idx, title }) => (
                  <div key={`c-${idx}`} class="dzikir-lib-custom-row">
                    <button type="button" class="dzikir-lib-card dzikir-lib-custom-btn" onClick={() => pick(zkr)}>
                      <div class="dzikir-lib-title">{title}</div>
                      <div class="dzikir-lib-arabic" dir="rtl">
                        {zkr.arabic || '-'}
                      </div>
                    </button>
                    <button
                      type="button"
                      class="btn btn-icon btn-icon--plain btn-danger"
                      aria-label={`${t('btn_delete')} ${title}`}
                      style={{ flexShrink: 0 }}
                      onClick={() => deleteCustomAzkar(idx)}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z" />
                      </svg>
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
          <div class="modal-actions" style={{ marginTop: '16px' }}>
            <button type="button" class="btn btn-text btn-block" onClick={() => closeLibraryModal(false)}>
              {t('btn_close')}
            </button>
          </div>
        </div>
      </div>

      <CustomAzkarModalView />
    </>
  );
}

let slotRegistered = false;

export function mountDzikirLibraryModals(): void {
  if (slotRegistered) return;
  slotRegistered = true;
  registerSlot('modal', () => <DzikirLibraryModalsView />, 30);
}

export function showLibraryModal(): void {
  mountDzikirLibraryModals();
  showLibraryLogic();
}

export function openCustomAzkarModal(): void {
  mountDzikirLibraryModals();
  openCustomAzkarLogic();
}
