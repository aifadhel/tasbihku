import { dispatch } from '../../app/command-bus.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import type { CustomDzikir, DzikirPage } from '../../shared/state.schema.js';
import { saveState, state } from '../../shared/store.js';
import {
  type EditorPageItem,
  type EditorSessionState,
  editorState,
  normalizeBilingual
} from './dzikir-custom.store.js';

export function getEditorSession(): EditorSessionState | null {
  return editorState.value.session;
}

function normalizePage(p: Record<string, unknown>, fallbackId: number): EditorPageItem {
  return {
    id: (p.id as string | number | undefined) ?? fallbackId,
    arabic: String(p.arabic || ''),
    latin: String(p.latin || ''),
    translation: normalizeBilingual(p.translation),
    reference: (p.reference as EditorPageItem['reference']) ?? '',
    target: Number(p.target) || 1
  };
}

export async function openEditor(type: string, id: string | number | null = null): Promise<void> {
  const now = Date.now();
  let session: EditorSessionState;

  if (type === 'new') {
    session = {
      id: now,
      name: '',
      pages: [{ id: now + 1, arabic: '', latin: '', translation: { id: '', en: '' }, reference: '', target: 10 }]
    };
  } else if (type === 'custom') {
    const existing = state.customList.find((i) => String(i.id) === String(id));
    const cloned = existing ? structuredClone(existing) : { id: now, name: '', pages: [] };
    session = {
      id: cloned.id,
      name: getLocalizedText(cloned.name, state.language || 'id'),
      pages: (cloned.pages || []).map((p, idx) => normalizePage(p as Record<string, unknown>, now + idx + 1))
    };
  } else {
    const raw = (await dispatch('dzikir:get-session', { type, id: null })) as {
      id?: string | number;
      name?: unknown;
      pages?: Array<Record<string, unknown>>;
    } | null;
    const cloned = raw ? structuredClone(raw) : { id: type, name: type, pages: [] };
    session = {
      id: cloned?.id ?? type,
      name: getLocalizedText(cloned?.name, state.language || 'id'),
      pages: (cloned?.pages || []).map((p, idx) => normalizePage(p, now + idx + 1))
    };
  }

  editorState.value = { type, id, session };
  dispatch('settings:show-page', { arg: 'page-editor' }).catch(() => {});
}

export function setEditorSessionName(name: string): void {
  const cur = editorState.value;
  if (!cur.session) return;
  editorState.value = { ...cur, session: { ...cur.session, name } };
}

export function updateEditorPage(index: number, patch: Partial<EditorPageItem>): void {
  const cur = editorState.value;
  if (!cur.session) return;
  const pages = cur.session.pages.map((p, idx) => (idx === index ? { ...p, ...patch } : p));
  editorState.value = { ...cur, session: { ...cur.session, pages } };
}

export function updateEditorPageTranslation(index: number, lang: 'id' | 'en', text: string): void {
  const cur = editorState.value;
  if (!cur.session) return;
  const pages = cur.session.pages.map((p, idx) =>
    idx === index ? { ...p, translation: { ...p.translation, [lang]: text } } : p
  );
  editorState.value = { ...cur, session: { ...cur.session, pages } };
}

export function addEditorPage(page?: Partial<EditorPageItem>): void {
  const cur = editorState.value;
  if (!cur.session) return;
  const nextPage: EditorPageItem = {
    id: Date.now() + Math.random(),
    arabic: page?.arabic ?? '',
    latin: page?.latin ?? '',
    translation: page?.translation ? normalizeBilingual(page.translation) : { id: '', en: '' },
    reference: page?.reference ?? '',
    target: page?.target ?? 10
  };
  editorState.value = { ...cur, session: { ...cur.session, pages: [...cur.session.pages, nextPage] } };
}

export function replaceOrAppendEditorPages(name: string, freshPages: EditorPageItem[], replaceAll: boolean): void {
  const cur = editorState.value;
  if (!cur.session) return;
  const nextName = replaceAll || !cur.session.name.trim() ? name : cur.session.name;
  const nextPages = replaceAll ? freshPages : [...cur.session.pages, ...freshPages];
  editorState.value = { ...cur, session: { ...cur.session, name: nextName, pages: nextPages } };
}

export function moveEditorPage(index: number, dir: -1 | 1): void {
  const cur = editorState.value;
  const targetIdx = index + dir;
  if (!cur.session || targetIdx < 0 || targetIdx >= cur.session.pages.length) return;
  const pages = [...cur.session.pages];
  const a = pages[index];
  const b = pages[targetIdx];
  if (!a || !b) return;
  pages[index] = b;
  pages[targetIdx] = a;
  editorState.value = { ...cur, session: { ...cur.session, pages } };
}

export function requestDeleteEditorPage(index: number): void {
  const cur = editorState.value;
  if (!cur.session) return;
  if (cur.session.pages.length <= 1) {
    dispatch('ui:show-modal', { title: 'Error', message: t('modal_min_1_page'), isAlert: true }).catch(() => {});
    return;
  }
  dispatch('ui:show-modal', {
    title: t('modal_delete_page_title'),
    message: t('modal_delete_page_msg_index', { index: index + 1 }),
    onYes: () => {
      const latest = editorState.value;
      if (!latest.session) return;
      const pages = latest.session.pages.filter((_, idx) => idx !== index);
      editorState.value = { ...latest, session: { ...latest.session, pages } };
    }
  }).catch(() => {});
}

export function saveEditorSession(): void {
  const { type, id, session } = editorState.value;
  if (!session) return;
  const trimmedName = session.name.trim();
  if (type === 'custom' || type === 'new') {
    if (!trimmedName) {
      dispatch('ui:show-modal', { title: 'Error', message: t('modal_dzikir_name_empty'), isAlert: true }).catch(
        () => {}
      );
      return;
    }
  }
  const cleanPages: DzikirPage[] = session.pages.map((p) => ({
    ...p,
    target: !p.target || p.target < 1 ? 1 : p.target
  }));
  const cleanSession: CustomDzikir = {
    id: session.id,
    name: type === 'custom' || type === 'new' ? trimmedName : session.name,
    pages: cleanPages
  };

  if (type === 'new') state.customList.push(cleanSession);
  else if (type === 'custom') {
    const idx = state.customList.findIndex((i) => String(i.id) === String(id));
    if (idx >= 0) state.customList[idx] = cleanSession;
  } else if (type) {
    state.guidedData[type] = cleanPages;
  }
  saveState();
  dispatch('ui:show-modal', {
    title: t('modal_success'),
    message: t('modal_saved'),
    isAlert: true,
    onYes: () => dispatch('settings:go-back', { fallback: 'page-menu' }).catch(() => {})
  }).catch(() => {});
}

export function confirmRestoreGuided(): void {
  const { type } = editorState.value;
  dispatch('ui:show-modal', {
    title: t('modal_reset_guided_title'),
    message: t('modal_reset_guided_msg'),
    onYes: () => {
      if (type) delete state.guidedData[type];
      saveState();
      dispatch('ui:show-modal', {
        title: t('modal_success'),
        message: t('modal_success_default'),
        isAlert: true,
        onYes: () => dispatch('settings:go-back', { fallback: 'page-menu' }).catch(() => {})
      }).catch(() => {});
    }
  }).catch(() => {});
}
