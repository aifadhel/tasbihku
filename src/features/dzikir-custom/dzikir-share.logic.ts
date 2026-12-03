import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { shareModalState } from './dzikir-custom.store.js';
import { selectQrShareTarget } from './dzikir-share-compact.js';

let renderSeq = 0;

function revokeUrl(url: string): void {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
}

function buildPngFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `tasbihku-${slug || 'dzikir'}.png`;
}

async function copyText(text: string, fallbackInputId: string, toastKey: string): Promise<void> {
  if (!text) return;
  let copied = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      /* fallback below */
    }
  }
  if (!copied && typeof document !== 'undefined') {
    const el = document.getElementById(fallbackInputId) as HTMLInputElement | HTMLTextAreaElement | null;
    el?.select?.();
    document.execCommand?.('copy');
  }
  void ports.notify.toast(t(toastKey));
}

async function renderShareCardForPage(id: string | number, requestedPage: number): Promise<void> {
  const seq = ++renderSeq;
  const item = state.customList.find((i) => String(i.id) === String(id));
  if (!item) return;
  const pages = item.pages || [];
  const pageIndex = Math.max(0, Math.min(requestedPage, Math.max(0, pages.length - 1)));
  const lang = state.language === 'en' ? 'en' : 'id';
  const title = getLocalizedText(item.name, lang) || 'TasbihKu';
  const baseUrl =
    typeof window !== 'undefined' ? `${window.location.origin || ''}${window.location.pathname || '/'}` : '';

  shareModalState.value = { ...shareModalState.value, pageIndex, rendering: true, error: '' };
  let url = '';
  let code = '';
  try {
    const target = await selectQrShareTarget(item, pageIndex, baseUrl);
    url = target.fullUrl;
    code = target.fullToken;
    if (seq !== renderSeq || !shareModalState.value.open) return;

    const page = pages[pageIndex] ?? { arabic: '', translation: '', reference: '', target: 33 };
    const { renderDzikirShareCard } = await import('./dzikir-share-card.js');
    const rendered = await renderDzikirShareCard({
      title,
      arabic: page.arabic || '',
      translation: getLocalizedText(page.translation, lang),
      reference: getLocalizedText(page.reference, lang),
      target: Number(page.target) || 33,
      pageNumber: pageIndex + 1,
      totalPages: Math.max(1, pages.length),
      qrUrl: target.qrUrl,
      qrEcc: target.ecc,
      qrMode: target.qrMode,
      brandTitle: 'TasbihKu',
      scanLabel: t('share_card_scan_hint'),
      pageQrNote: t('share_card_qr_page_short'),
      noQrNote: t('share_card_no_qr_short')
    });
    if (seq !== renderSeq || !shareModalState.value.open) return;

    revokeUrl(shareModalState.value.previewUrl);
    const previewUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(rendered.blob) : '';
    shareModalState.value = {
      ...shareModalState.value,
      url,
      code,
      rendering: false,
      error: '',
      previewUrl,
      cardBlob: rendered.blob,
      qrMode: target.qrMode
    };
  } catch (err) {
    console.error('Failed to render share card:', err);
    if (seq !== renderSeq || !shareModalState.value.open) return;
    shareModalState.value = {
      ...shareModalState.value,
      url,
      code,
      rendering: false,
      error: t('share_card_error'),
      cardBlob: null
    };
  }
}

export async function shareCustomDzikir(id: string | number): Promise<void> {
  const item = state.customList.find((i) => String(i.id) === String(id));
  if (!item) return;
  const title = getLocalizedText(item.name, state.language || 'id');
  revokeUrl(shareModalState.value.previewUrl);
  shareModalState.value = {
    open: true,
    itemId: id,
    title,
    url: '',
    code: '',
    pageIndex: 0,
    totalPages: (item.pages || []).length,
    rendering: true,
    error: '',
    previewUrl: '',
    cardBlob: null,
    qrMode: 'full'
  };
  registerModalOpen('share-dzikir-modal', closeShareDzikirModal);
  await renderShareCardForPage(id, 0);
}

export function stepSharePage(delta: number): void {
  const s = shareModalState.value;
  if (!s.open || s.itemId === null || s.totalPages <= 1) return;
  const next = Math.max(0, Math.min(s.totalPages - 1, s.pageIndex + delta));
  if (next !== s.pageIndex) void renderShareCardForPage(s.itemId, next);
}

export function retryShareCardRender(): void {
  const s = shareModalState.value;
  if (s.open && s.itemId !== null) void renderShareCardForPage(s.itemId, s.pageIndex);
}

export function downloadShareCardPng(): void {
  const s = shareModalState.value;
  if (!s.cardBlob || typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return;
  const href = URL.createObjectURL(s.cardBlob);
  const a = document.createElement('a');
  a.href = href;
  a.download = buildPngFilename(s.title);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => revokeUrl(href), 1000);
  void ports.notify.toast(t('toast_card_downloaded'));
}

export function canShareCardFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') return true;
  try {
    return navigator.canShare({ files: [new File(['x'], 'card.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

export async function shareCardImage(): Promise<void> {
  const s = shareModalState.value;
  if (!s.cardBlob) return;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
    const file = new File([s.cardBlob], buildPngFilename(s.title), { type: 'image/png' });
    if (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: `TasbihKu: ${s.title}`, text: s.title, files: [file] });
        return;
      } catch (err) {
        if ((err as { name?: string } | null)?.name === 'AbortError') return;
      }
    }
  }
  downloadShareCardPng();
}

export function closeShareDzikirModal(fromPopstate = false): void {
  renderSeq++;
  revokeUrl(shareModalState.value.previewUrl);
  shareModalState.value = { ...shareModalState.value, open: false, rendering: false, previewUrl: '', cardBlob: null };
  registerModalClose('share-dzikir-modal', fromPopstate);
}

export const copyShareLink = (): Promise<void> =>
  copyText(shareModalState.value.url, 'share-link-input', 'toast_share_link_copied');

export const copyShareCode = (): Promise<void> =>
  copyText(shareModalState.value.code, 'share-code-input', 'toast_share_code_copied');
