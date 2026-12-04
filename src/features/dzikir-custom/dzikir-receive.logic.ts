import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { type ReceiveInputTab, receiveModalState, type SanitizedSharePayload } from './dzikir-custom.store.js';
import { computeAppendPlan, findDuplicateCustomDzikir, mergePagesIntoTarget } from './dzikir-receive-merge.js';
import { extractDzikirPayloadFromInput, regenerateDzikirIds, validateDzikirPayload } from './dzikir-share-codec.js';
import { decodeAnyDzikirPayload } from './dzikir-share-compact.js';

export { findDuplicateCustomDzikir };

const CLEAR_PREVIEW = {
  busy: false,
  error: '',
  pending: null,
  duplicateId: null,
  duplicateName: '',
  appendTargetId: null
} as const;

function revokeImageUrl(url: string): void {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
}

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
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  receiveModalState.value = {
    open: true,
    view: 'input',
    activeTab: 'image',
    inputText: '',
    imagePreviewUrl: '',
    ...CLEAR_PREVIEW
  };
  registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export function closeReceiveDzikirModal(fromPopstate = false): void {
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  receiveModalState.value = { ...receiveModalState.value, open: false, imagePreviewUrl: '', ...CLEAR_PREVIEW };
  registerModalClose('receive-dzikir-modal', fromPopstate);
}

export function setReceiveTab(tab: ReceiveInputTab): void {
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  receiveModalState.value = { ...receiveModalState.value, activeTab: tab, imagePreviewUrl: '', busy: false, error: '' };
}

export function setReceiveError(message: string): void {
  receiveModalState.value = { ...receiveModalState.value, busy: false, error: message };
}

export function backToReceiveInput(): void {
  receiveModalState.value = { ...receiveModalState.value, view: 'input', ...CLEAR_PREVIEW };
}

export function setAppendTargetId(id: string): void {
  const match = (state.customList ?? []).find((item) => String(item.id) === id);
  if (match) receiveModalState.value = { ...receiveModalState.value, appendTargetId: match.id };
}

export function showReceivePreview(sanitizedData: SanitizedSharePayload): void {
  const wasOpen = receiveModalState.value.open;
  const dup = findDuplicateCustomDzikir(sanitizedData);
  const appendTargetId = dup?.id ?? state.customList?.[0]?.id ?? null;
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  receiveModalState.value = {
    ...receiveModalState.value,
    open: true,
    view: 'preview',
    imagePreviewUrl: '',
    busy: false,
    error: '',
    pending: sanitizedData,
    duplicateId: dup?.id ?? null,
    duplicateName: dup?.name ?? '',
    appendTargetId
  };
  if (!wasOpen) registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

async function decodeAndValidateToken(token: string): Promise<SanitizedSharePayload | null> {
  try {
    const validation = validateDzikirPayload(await decodeAnyDzikirPayload(token));
    return validation.valid ? validation.sanitized : null;
  } catch {
    return null;
  }
}

export async function importDzikirFromRawText(rawVal: string): Promise<boolean> {
  const token = extractDzikirPayloadFromInput(rawVal);
  const sanitized = token ? await decodeAndValidateToken(token) : null;
  if (!sanitized) {
    setReceiveError(t('modal_invalid_dzikir_code'));
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  }
  showReceivePreview(sanitized);
  return true;
}

export async function importDzikirFromCameraScan(rawText: string): Promise<boolean> {
  ports.media.vibrate(40);
  return importDzikirFromRawText(rawText);
}

export function previewDzikirFromInput(explicitInput?: string): Promise<boolean> {
  const rawVal = explicitInput !== undefined ? explicitInput : receiveModalState.value.inputText;
  return importDzikirFromRawText(rawVal);
}

export async function importDzikirFromImageFile(file: File): Promise<void> {
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  const imagePreviewUrl =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
  receiveModalState.value = { ...receiveModalState.value, imagePreviewUrl, busy: true, error: '' };
  try {
    const { decodeQrFromImageFile } = await import('./dzikir-qr-scanner.js');
    const decoded = await decodeQrFromImageFile(file);
    if (!receiveModalState.value.open || receiveModalState.value.activeTab !== 'image') return;
    if (!decoded || !(await importDzikirFromRawText(decoded))) {
      setReceiveError(t('receive_image_not_found'));
    }
  } catch {
    setReceiveError(t('receive_image_not_found'));
  }
}

export function confirmAppendReceivedDzikir(): void {
  const { pending, appendTargetId } = receiveModalState.value;
  if (!pending || appendTargetId === null) return;
  const list = state.customList ?? [];
  const idx = list.findIndex((item) => String(item.id) === String(appendTargetId));
  const target = idx >= 0 ? list[idx] : undefined;
  if (!target) return;
  const plan = computeAppendPlan(target, pending);
  if (plan.addPages.length === 0 || plan.capped) return;
  list[idx] = mergePagesIntoTarget(target, plan.addPages);
  saveState();
  closeReceiveDzikirModal(false);
  const key = plan.skippedCount > 0 ? 'toast_dzikir_appended_skipped' : 'toast_dzikir_appended';
  void ports.notify.toast(t(key, { added: plan.addPages.length, skipped: plan.skippedCount, name: plan.targetName }));
}

export function confirmSaveReceivedDzikir(mode: 'new' | 'replace' = 'new'): void {
  const { pending, duplicateId } = receiveModalState.value;
  if (!pending) return;
  const freshItem = regenerateDzikirIds(pending);
  if (!Array.isArray(state.customList)) state.customList = [];
  if (mode === 'replace' && duplicateId !== null) {
    const idx = state.customList.findIndex((item) => String(item.id) === String(duplicateId));
    if (idx >= 0) {
      state.customList[idx] = { ...freshItem, id: state.customList[idx]?.id ?? freshItem.id };
      saveState();
      closeReceiveDzikirModal(false);
      void ports.notify.toast(t('toast_dzikir_replaced', { name: freshItem.name }));
      return;
    }
  }
  state.customList.push(freshItem);
  saveState();
  closeReceiveDzikirModal(false);
  void ports.notify.toast(t('toast_dzikir_imported', { name: freshItem.name }));
}

export async function handleSharedDzikirDeepLink(token: string): Promise<boolean> {
  if (!token) return false;
  const cleanToken = extractDzikirPayloadFromInput(token) || token;
  const sanitized = await decodeAndValidateToken(cleanToken);
  if (sanitized) {
    showReceivePreview(sanitized);
    return true;
  }
  void ports.notify.toast(t('modal_invalid_dzikir_code'));
  return false;
}
