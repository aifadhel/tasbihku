import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { type ReceiveInputTab, receiveModalState, type SanitizedSharePayload } from './dzikir-custom.store.js';
import { extractDzikirPayloadFromInput, regenerateDzikirIds, validateDzikirPayload } from './dzikir-share-codec.js';
import { decodeAnyDzikirPayload } from './dzikir-share-compact.js';

export function modalOverlayHandlers(onClose: () => void): {
  onClick: (e: MouseEvent) => void;
  onKeyDown: (e: KeyboardEvent) => void;
} {
  return {
    onClick: (e: MouseEvent) => {
      if (e.target === e.currentTarget) {
        e.stopPropagation();
        onClose();
      }
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }
  };
}

export function openReceiveDzikirModal(): void {
  receiveModalState.value = {
    open: true,
    view: 'input',
    activeTab: 'image',
    inputText: '',
    busy: false,
    error: '',
    pending: null
  };
  registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export function closeReceiveDzikirModal(fromPopstate = false): void {
  receiveModalState.value = { ...receiveModalState.value, open: false, busy: false, error: '', pending: null };
  registerModalClose('receive-dzikir-modal', fromPopstate);
}

export function setReceiveTab(tab: ReceiveInputTab): void {
  receiveModalState.value = { ...receiveModalState.value, activeTab: tab, busy: false, error: '' };
}

export function setReceiveError(message: string): void {
  receiveModalState.value = { ...receiveModalState.value, busy: false, error: message };
}

export function backToReceiveInput(): void {
  receiveModalState.value = { ...receiveModalState.value, view: 'input', busy: false, error: '', pending: null };
}

export function showReceivePreview(sanitizedData: SanitizedSharePayload): void {
  const wasOpen = receiveModalState.value.open;
  receiveModalState.value = {
    ...receiveModalState.value,
    open: true,
    view: 'preview',
    busy: false,
    error: '',
    pending: sanitizedData
  };
  if (!wasOpen) registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export async function importDzikirFromRawText(rawVal: string): Promise<boolean> {
  const token = extractDzikirPayloadFromInput(rawVal);
  if (!token) {
    setReceiveError(t('modal_invalid_dzikir_code'));
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  }
  try {
    const validation = validateDzikirPayload(await decodeAnyDzikirPayload(token));
    if (!validation.valid) {
      setReceiveError(t('modal_invalid_dzikir_code'));
      void ports.notify.toast(t('modal_invalid_dzikir_code'));
      return false;
    }
    showReceivePreview(validation.sanitized);
    return true;
  } catch {
    setReceiveError(t('modal_invalid_dzikir_code'));
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  }
}

export function previewDzikirFromInput(explicitInput?: string): Promise<boolean> {
  const rawVal = explicitInput !== undefined ? explicitInput : receiveModalState.value.inputText;
  return importDzikirFromRawText(rawVal);
}

export async function importDzikirFromImageFile(file: File): Promise<void> {
  receiveModalState.value = { ...receiveModalState.value, busy: true, error: '' };
  try {
    const { decodeQrFromImageFile } = await import('./dzikir-qr-scanner.js');
    const decoded = await decodeQrFromImageFile(file);
    if (!decoded) {
      setReceiveError(t('receive_image_not_found'));
      return;
    }
    const ok = await importDzikirFromRawText(decoded);
    if (!ok) setReceiveError(t('receive_image_not_found'));
  } catch {
    setReceiveError(t('receive_image_not_found'));
  }
}

export function confirmSaveReceivedDzikir(): void {
  const pending = receiveModalState.value.pending;
  if (!pending) return;
  const freshItem = regenerateDzikirIds(pending);
  if (!Array.isArray(state.customList)) state.customList = [];
  state.customList.push(freshItem);
  saveState();
  closeReceiveDzikirModal(false);
  void ports.notify.toast(t('toast_dzikir_imported', { name: freshItem.name }));
}

export async function handleSharedDzikirDeepLink(token: string): Promise<boolean> {
  if (!token) return false;
  const cleanToken = extractDzikirPayloadFromInput(token) || token;
  try {
    const validation = validateDzikirPayload(await decodeAnyDzikirPayload(cleanToken));
    if (validation.valid) {
      showReceivePreview(validation.sanitized);
      return true;
    }
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  } catch {
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  }
}
