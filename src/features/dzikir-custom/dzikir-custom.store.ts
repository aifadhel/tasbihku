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
  itemId: string | number | null;
  title: string;
  url: string;
  code: string;
  pageIndex: number;
  totalPages: number;
  rendering: boolean;
  sharingAll: boolean;
  error: string;
  previewUrl: string;
  cardBlob: Blob | null;
  qrMode: 'full' | 'page' | 'none';
  qrScope: 'auto' | 'page';
  canQrFitAll: boolean;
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

export type ReceiveInputTab = 'image' | 'camera' | 'link';

export interface ReceiveModalState {
  open: boolean;
  view: 'input' | 'preview';
  activeTab: ReceiveInputTab;
  inputText: string;
  imagePreviewUrl: string;
  busy: boolean;
  error: string;
  pending: SanitizedSharePayload | null;
  duplicateId: string | number | null;
  duplicateName: string;
  appendTargetId: string | number | null;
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

const INITIAL_SHARE_MODAL: ShareModalState = {
  open: false,
  itemId: null,
  title: '',
  url: '',
  code: '',
  pageIndex: 0,
  totalPages: 0,
  rendering: false,
  sharingAll: false,
  error: '',
  previewUrl: '',
  cardBlob: null,
  qrMode: 'full',
  qrScope: 'auto',
  canQrFitAll: true
};

const INITIAL_RECEIVE_MODAL: ReceiveModalState = {
  open: false,
  view: 'input',
  activeTab: 'image',
  inputText: '',
  imagePreviewUrl: '',
  busy: false,
  error: '',
  pending: null,
  duplicateId: null,
  duplicateName: '',
  appendTargetId: null
};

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
export const shareModalState = signal<ShareModalState>({ ...INITIAL_SHARE_MODAL });
export const receiveModalState = signal<ReceiveModalState>({ ...INITIAL_RECEIVE_MODAL });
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
  shareModalState.value = { ...INITIAL_SHARE_MODAL };
  receiveModalState.value = { ...INITIAL_RECEIVE_MODAL };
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
