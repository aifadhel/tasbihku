import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { receiveModalState, type SanitizedSharePayload, shareModalState } from './dzikir-custom.store.js';
import {
  decodeDzikirPayload,
  encodeDzikirPayload,
  extractDzikirPayloadFromInput,
  regenerateDzikirIds,
  validateDzikirPayload
} from './dzikir-share-codec.js';

async function copyText(text: string, fallbackInputId: string, toastKey: string): Promise<void> {
  if (!text) return;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (typeof document !== 'undefined') {
      const el = document.getElementById(fallbackInputId) as HTMLInputElement | HTMLTextAreaElement | null;
      el?.select?.();
      document.execCommand?.('copy');
    }
  } catch (_) {
    if (typeof document !== 'undefined') {
      const el = document.getElementById(fallbackInputId) as HTMLInputElement | HTMLTextAreaElement | null;
      el?.select?.();
      document.execCommand?.('copy');
    }
  }
  void ports.notify.toast(t(toastKey));
}

export async function shareCustomDzikir(id: string | number): Promise<void> {
  const item = state.customList.find((i) => String(i.id) === String(id));
  if (!item) return;
  const itemName = getLocalizedText(item.name, state.language || 'id');
  try {
    const token = encodeDzikirPayload(item);
    const origin = typeof window !== 'undefined' ? window.location.origin || '' : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname || '/' : '/';
    const shareUrl = `${origin}${pathname}#dzikir=${token}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `TasbihKu: ${itemName}`,
          text: `${itemName} (${(item.pages || []).length} Halaman)`,
          url: shareUrl
        });
        return;
      } catch (err) {
        if ((err as { name?: string } | null)?.name === 'AbortError') return;
      }
    }
    openShareDzikirModal(itemName, shareUrl, token);
  } catch (e) {
    console.error('Failed to share dzikir:', e);
    void ports.notify.toast(t('toast_share_error'));
  }
}

export function openShareDzikirModal(title: string, url: string, code: string): void {
  shareModalState.value = { open: true, title, url, code };
  registerModalOpen('share-dzikir-modal', closeShareDzikirModal);
}

export function closeShareDzikirModal(fromPopstate = false): void {
  shareModalState.value = { ...shareModalState.value, open: false };
  registerModalClose('share-dzikir-modal', fromPopstate);
}

export const copyShareLink = (): Promise<void> =>
  copyText(shareModalState.value.url, 'share-link-input', 'toast_share_link_copied');

export const copyShareCode = (): Promise<void> =>
  copyText(shareModalState.value.code, 'share-code-input', 'toast_share_code_copied');

export function openReceiveDzikirModal(): void {
  receiveModalState.value = { open: true, view: 'input', inputText: '', pending: null };
  registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export function closeReceiveDzikirModal(fromPopstate = false): void {
  receiveModalState.value = { ...receiveModalState.value, open: false, pending: null };
  registerModalClose('receive-dzikir-modal', fromPopstate);
}

export function backToReceiveInput(): void {
  receiveModalState.value = { ...receiveModalState.value, view: 'input', pending: null };
}

export function showReceivePreview(sanitizedData: SanitizedSharePayload): void {
  const wasOpen = receiveModalState.value.open;
  receiveModalState.value = { ...receiveModalState.value, open: true, view: 'preview', pending: sanitizedData };
  if (!wasOpen) registerModalOpen('receive-dzikir-modal', closeReceiveDzikirModal);
}

export function previewDzikirFromInput(explicitInput?: string): void {
  const rawVal = explicitInput !== undefined ? explicitInput : receiveModalState.value.inputText;
  const token = extractDzikirPayloadFromInput(rawVal);
  if (!token) {
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return;
  }
  try {
    const validation = validateDzikirPayload(decodeDzikirPayload(token));
    if (!validation.valid) {
      void ports.notify.toast(t('modal_invalid_dzikir_code'));
      return;
    }
    showReceivePreview(validation.sanitized);
  } catch (_) {
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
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

export function handleSharedDzikirDeepLink(token: string): boolean {
  if (!token) return false;
  const cleanToken = extractDzikirPayloadFromInput(token) || token;
  try {
    const validation = validateDzikirPayload(decodeDzikirPayload(cleanToken));
    if (validation.valid) {
      showReceivePreview(validation.sanitized);
      return true;
    }
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  } catch (_) {
    void ports.notify.toast(t('modal_invalid_dzikir_code'));
    return false;
  }
}
