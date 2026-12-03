import { signal } from '@preact/signals';
import type { LocalizedText } from '../../shared/state.schema.js';

export interface BilingualText {
  id: string;
  en: string;
  [key: string]: unknown;
}

export interface EditorPageItem {
  id: string | number;
  arabic: string;
  latin: string;
  translation: BilingualText;
  reference: LocalizedText;
  target: number;
  [key: string]: unknown;
}

export interface EditorSessionState {
  id: string | number;
  name: string;
  pages: EditorPageItem[];
  [key: string]: unknown;
}

export interface EditorStoreValue {
  type: string | null;
  id: string | number | null;
  session: EditorSessionState | null;
}

export interface LibraryModalState {
  open: boolean;
  query: string;
}

export interface CustomAzkarModalState {
  open: boolean;
  name: string;
  arabic: string;
  latin: string;
  target: string;
  transLang: 'id' | 'en';
  translations: BilingualText;
}

export interface ShareModalState {
  open: boolean;
  title: string;
  url: string;
  code: string;
}

export interface SanitizedSharePage {
  arabic: string;
  latin: string;
  translation: LocalizedText;
  reference: LocalizedText;
  target: number;
}

export interface SanitizedSharePayload {
  name: string;
  pages: SanitizedSharePage[];
}

export interface ReceiveModalState {
  open: boolean;
  view: 'input' | 'preview';
  inputText: string;
  pending: SanitizedSharePayload | null;
}

export interface AiModalState {
  open: boolean;
  openSeq: number;
  request: string;
  lang: 'id' | 'en';
  promptPreview: string;
  responseText: string;
  feedback: string;
  feedbackTone: 'error' | 'success';
}

export const editorState = signal<EditorStoreValue>({ type: null, id: null, session: null });
export const libraryModalState = signal<LibraryModalState>({ open: false, query: '' });
export const customAzkarModalState = signal<CustomAzkarModalState>({
  open: false,
  name: '',
  arabic: '',
  latin: '',
  target: '33',
  transLang: 'id',
  translations: { id: '', en: '' }
});
export const shareModalState = signal<ShareModalState>({ open: false, title: '', url: '', code: '' });
export const receiveModalState = signal<ReceiveModalState>({
  open: false,
  view: 'input',
  inputText: '',
  pending: null
});
export const aiModalState = signal<AiModalState>({
  open: false,
  openSeq: 0,
  request: '',
  lang: 'id',
  promptPreview: '',
  responseText: '',
  feedback: '',
  feedbackTone: 'error'
});

export function normalizeBilingual(val: unknown): BilingualText {
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    return { id: String(obj.id || ''), en: String(obj.en || '') };
  }
  return { id: typeof val === 'string' ? val : '', en: '' };
}

export function resetDzikirCustomStore(): void {
  editorState.value = { type: null, id: null, session: null };
  libraryModalState.value = { open: false, query: '' };
  customAzkarModalState.value = {
    open: false,
    name: '',
    arabic: '',
    latin: '',
    target: '33',
    transLang: 'id',
    translations: { id: '', en: '' }
  };
  shareModalState.value = { open: false, title: '', url: '', code: '' };
  receiveModalState.value = { open: false, view: 'input', inputText: '', pending: null };
  aiModalState.value = {
    open: false,
    openSeq: 0,
    request: '',
    lang: 'id',
    promptPreview: '',
    responseText: '',
    feedback: '',
    feedbackTone: 'error'
  };
}
