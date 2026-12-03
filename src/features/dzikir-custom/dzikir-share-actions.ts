import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { shareModalState } from './dzikir-custom.store.js';

export async function copyShareText(text: string, inputId: string, successKey: string): Promise<void> {
  if (!text) return;
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    // The browser can still offer manual selection when clipboard access is denied.
  }
  if (!copied) {
    const input = document.getElementById(inputId) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!input || input.value !== text || !shareModalState.value.open) return;
    const details = input.closest('details');
    if (details) details.open = true;
    input.focus();
    input.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      // Leave the value selected for the system Copy action.
    }
  }
  void ports.notify.toast(t(copied ? successKey : 'share_copy_manually'));
}

export async function sendFullDhikr(): Promise<void> {
  const { url, title } = shareModalState.value;
  if (!url) return;
  const data = { title, url };
  try {
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      await navigator.share(data);
      return;
    }
  } catch (err) {
    if ((err as { name?: string } | null)?.name === 'AbortError') return;
  }
  if (shareModalState.value.open && shareModalState.value.url === url) {
    await copyShareText(url, 'share-link-input', 'toast_share_link_copied');
  }
}
