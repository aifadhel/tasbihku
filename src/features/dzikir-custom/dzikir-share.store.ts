import { signal } from '@preact/signals';
import type { LocalizedText } from '../../shared/state.schema.js';
import type { CardFormat, CardTheme } from './dzikir-card-presets.js';

export type CarouselStatus = 'idle' | 'preparing' | 'ready';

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
  format: CardFormat;
  theme: CardTheme;
  showLatin: boolean;
  hasLatin: boolean;
  truncated: boolean;
  carouselStatus: CarouselStatus;
  carouselProgress: number;
  carouselTotal: number;
  preparedFiles: File[] | null;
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
  pageNumber?: number;
  pages: SanitizedSharePage[];
}

export type ReceiveInputTab = 'image' | 'camera' | 'link';

export interface BatchProgress {
  current: number;
  total: number;
}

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
  batchProgress: BatchProgress | null;
  batchNotice: string;
  customName: string;
  renaming: boolean;
}

export const INITIAL_SHARE_MODAL: ShareModalState = {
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
  canQrFitAll: true,
  format: 'feed',
  theme: 'emerald',
  showLatin: false,
  hasLatin: false,
  truncated: false,
  carouselStatus: 'idle',
  carouselProgress: 0,
  carouselTotal: 0,
  preparedFiles: null
};

export const INITIAL_RECEIVE_MODAL: ReceiveModalState = {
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
  appendTargetId: null,
  batchProgress: null,
  batchNotice: '',
  customName: '',
  renaming: false
};

export const shareModalState = signal<ShareModalState>({ ...INITIAL_SHARE_MODAL });
export const receiveModalState = signal<ReceiveModalState>({ ...INITIAL_RECEIVE_MODAL });

let receiveScanSeq = 0;

export const nextReceiveScanSeq = (): number => ++receiveScanSeq;
export const getReceiveScanSeq = (): number => receiveScanSeq;
export const cancelReceiveBatchScan = (): void => {
  receiveScanSeq++;
  receiveModalState.value = { ...receiveModalState.value, busy: false, batchProgress: null };
};

export function patchShareState(patch: Partial<ShareModalState>): void {
  shareModalState.value = { ...shareModalState.value, ...patch };
}

export function patchReceiveState(patch: Partial<ReceiveModalState>): void {
  receiveModalState.value = { ...receiveModalState.value, ...patch };
}

export const MAX_IMAGE_FILE_BYTES = 15 * 1024 * 1024;
export const ALLOWED_QR_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);

export function isAllowedRasterImage(file: File | null | undefined): boolean {
  if (!file) return false;
  const mime = (file.type || '').toLowerCase();
  if (mime) return ALLOWED_QR_IMAGE_TYPES.has(mime);
  return /\.(png|jpe?g|webp|gif|avif)$/i.test(file.name || '');
}

export function resetShareStores(): void {
  receiveScanSeq++;
  shareModalState.value = { ...INITIAL_SHARE_MODAL };
  receiveModalState.value = { ...INITIAL_RECEIVE_MODAL };
}
