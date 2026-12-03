import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen, swapModal } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { customAzkarModalState, libraryModalState, normalizeBilingual } from './dzikir-custom.store.js';
import { addEditorPage } from './dzikir-editor.logic.js';

export interface AzkarLibraryEntry {
  name: unknown;
  arabic?: string;
  latin?: string;
  translation?: unknown;
  reference?: unknown;
  target?: number;
}

let lastDeletedCustomAzkar: { item: Record<string, unknown>; index: number } | null = null;

export function showLibraryModal(): void {
  libraryModalState.value = { open: true, query: '' };
  registerModalOpen('library-modal', closeLibraryModal);
}

export function closeLibraryModal(fromPopstate = false): void {
  libraryModalState.value = { ...libraryModalState.value, open: false };
  registerModalClose('library-modal', fromPopstate);
}

export function filterLibrary(query: string): void {
  libraryModalState.value = { ...libraryModalState.value, query };
}

export function addFromLibrary(zkr: AzkarLibraryEntry): void {
  addEditorPage({
    arabic: zkr.arabic || '',
    latin: zkr.latin || '',
    translation: normalizeBilingual(zkr.translation),
    reference: (zkr.reference as string) || '',
    target: zkr.target || 33
  });
}

export function openCustomAzkarModal(): void {
  const activeLang = state.language === 'en' ? 'en' : 'id';
  customAzkarModalState.value = {
    open: true,
    name: '',
    arabic: '',
    latin: '',
    target: '33',
    transLang: activeLang,
    translations: { id: '', en: '' }
  };
  registerModalOpen('custom-azkar-modal', closeCustomAzkarModal);
}

export function closeCustomAzkarModal(fromPopstate = false): void {
  customAzkarModalState.value = { ...customAzkarModalState.value, open: false };
  registerModalClose('custom-azkar-modal', fromPopstate);
}

export function saveCustomAzkar(): void {
  const form = customAzkarModalState.value;
  const name = form.name.trim();
  const arabic = form.arabic.trim();
  const latin = form.latin.trim();
  const target = Number.parseInt(form.target || '33', 10) || 33;
  if (!name) {
    dispatch('ui:show-modal', { title: 'Error', message: t('modal_azkar_name_empty'), isAlert: true }).catch(() => {});
    return;
  }
  if (!state.customAzkar) state.customAzkar = [];
  state.customAzkar.push({
    name,
    arabic,
    latin,
    target,
    translation: { id: form.translations.id || '', en: form.translations.en || '' }
  });
  saveState();
  if (libraryModalState.value.open) {
    closeCustomAzkarModal(false);
  } else {
    customAzkarModalState.value = { ...customAzkarModalState.value, open: false };
    swapModal('custom-azkar-modal');
    showLibraryModal();
  }
}

export function deleteCustomAzkar(index: number): void {
  const item = state.customAzkar?.[index];
  if (!item) return;
  lastDeletedCustomAzkar = { item, index };
  state.customAzkar.splice(index, 1);
  saveState();
  void ports.notify.toast(t('modal_azkar_deleted') || 'Azkar dihapus', t('btn_undo') || 'Undo', () =>
    undoDeleteCustomAzkar()
  );
}

export function undoDeleteCustomAzkar(): void {
  if (!lastDeletedCustomAzkar?.item) return;
  if (!state.customAzkar) state.customAzkar = [];
  state.customAzkar.splice(lastDeletedCustomAzkar.index, 0, lastDeletedCustomAzkar.item);
  saveState();
  lastDeletedCustomAzkar = null;
}
