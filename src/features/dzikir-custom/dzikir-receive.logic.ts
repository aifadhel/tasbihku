import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { computeAppendPlan, findDuplicateCustomDzikir, mergePagesIntoTarget } from './dzikir-receive-merge.js';
import {
  cancelReceiveBatchScan,
  INITIAL_RECEIVE_MODAL,
  patchReceiveState,
  type ReceiveInputTab,
  receiveModalState,
  type SanitizedSharePayload
} from './dzikir-share.store.js';
import { extractDzikirPayloadFromInput, regenerateDzikirIds, validateDzikirPayload } from './dzikir-share-codec.js';
import { decodeAnyDzikirPayload } from './dzikir-share-compact.js';

export { cancelReceiveBatchScan, findDuplicateCustomDzikir };

const CLEAR_PREVIEW = {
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
} as const;

const revokeImageUrl = (url: string): void => {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
};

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
  const cur = receiveModalState.value;
  if (!cur.open && cur.busy) {
    patchReceiveState({ open: true });
    registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
    return;
  }
  cancelReceiveBatchScan();
  revokeImageUrl(cur.imagePreviewUrl);
  receiveModalState.value = { ...INITIAL_RECEIVE_MODAL, open: true };
  registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export function closeReceiveDzikirModal(fromPopstate = false): void {
  cancelReceiveBatchScan();
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  receiveModalState.value = { ...INITIAL_RECEIVE_MODAL };
  registerModalClose('receive-dzikir-modal', fromPopstate);
}

export function setReceiveTab(tab: ReceiveInputTab): void {
  cancelReceiveBatchScan();
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  patchReceiveState({ activeTab: tab, imagePreviewUrl: '', busy: false, error: '', batchProgress: null });
}

export const setReceiveError = (error: string): void => patchReceiveState({ busy: false, error, batchProgress: null });
export const backToReceiveInput = (): void => {
  cancelReceiveBatchScan();
  patchReceiveState({ view: 'input', ...CLEAR_PREVIEW });
};
export const setAppendTargetId = (id: string): void => {
  const match = (state.customList ?? []).find((item) => String(item.id) === id);
  if (match) patchReceiveState({ appendTargetId: match.id });
};
export const setReceiveCustomName = (customName: string): void => patchReceiveState({ customName });
export const toggleReceiveRenaming = (): void => {
  const cur = receiveModalState.value;
  patchReceiveState({ renaming: !cur.renaming, customName: cur.customName || cur.pending?.name || '' });
};

export function showReceivePreview(sanitizedData: SanitizedSharePayload, batchNotice = ''): void {
  const wasOpen = receiveModalState.value.open;
  const dup = findDuplicateCustomDzikir(sanitizedData);
  const appendTargetId = dup?.id ?? state.customList?.[0]?.id ?? null;
  revokeImageUrl(receiveModalState.value.imagePreviewUrl);
  patchReceiveState({
    open: true,
    view: 'preview',
    imagePreviewUrl: '',
    ...CLEAR_PREVIEW,
    pending: sanitizedData,
    duplicateId: dup?.id ?? null,
    duplicateName: dup?.name ?? '',
    appendTargetId,
    batchNotice,
    customName: sanitizedData.name
  });
  if (!wasOpen) registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export async function decodeAndValidateToken(token: string): Promise<SanitizedSharePayload | null> {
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
  const token = extractDzikirPayloadFromInput(rawText);
  const sanitized = token ? await decodeAndValidateToken(token) : null;
  if (!sanitized) return false;
  ports.media.vibrate(40);
  showReceivePreview(sanitized);
  return true;
}

export const previewDzikirFromInput = (explicitInput?: string): Promise<boolean> =>
  importDzikirFromRawText(explicitInput !== undefined ? explicitInput : receiveModalState.value.inputText);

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
  const { pending, duplicateId, customName, renaming } = receiveModalState.value;
  if (!pending) return;
  if (!Array.isArray(state.customList)) state.customList = [];
  if (mode === 'replace' && duplicateId !== null) {
    const freshReplace = regenerateDzikirIds(pending);
    const idx = state.customList.findIndex((item) => String(item.id) === String(duplicateId));
    if (idx >= 0) {
      state.customList[idx] = { ...freshReplace, id: state.customList[idx]?.id ?? freshReplace.id };
      saveState();
      closeReceiveDzikirModal(false);
      void ports.notify.toast(t('toast_dzikir_replaced', { name: freshReplace.name }));
      return;
    }
  }
  const chosenName = renaming ? customName.trim().slice(0, 100) : '';
  const freshItem = regenerateDzikirIds(chosenName ? { ...pending, name: chosenName } : pending);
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
