import { ports } from '../../app/ports.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { shareModalState } from './dzikir-custom.store.js';
import type { EncodableDzikir } from './dzikir-share-codec.js';
import {
  type QrScopePreference,
  type QrShareMode,
  type QrShareTarget,
  selectQrShareTarget
} from './dzikir-share-compact.js';

const MAX_CAROUSEL_SHARE_PAGES = 10;

export function cardImportLabel(mode: QrShareMode, page: number, total: number): string {
  if (mode === 'none') return t('share_card_no_qr_short');
  if (total === 1) return t('share_card_scan_hint');
  if (mode === 'page') return t('share_card_qr_page_short', { num: page });
  return t('share_card_qr_full', { total });
}

export function buildPngFilename(title: string, pageSuffix = ''): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `tasbihku-${slug || 'dzikir'}${pageSuffix ? `-${pageSuffix}` : ''}.png`;
}

export function getShareBaseUrl(): string {
  return typeof window !== 'undefined' ? `${window.location.origin || ''}${window.location.pathname || '/'}` : '';
}

export async function renderPageCardBlob(
  item: EncodableDzikir,
  requestedPage: number,
  qrScope: QrScopePreference,
  lang: 'id' | 'en',
  precomputedTarget?: QrShareTarget
): Promise<{ blob: Blob; target: QrShareTarget; qrMode: QrShareMode; pageIndex: number }> {
  const pages = item.pages || [];
  const pageIndex = Math.max(0, Math.min(requestedPage, Math.max(0, pages.length - 1)));
  const title = getLocalizedText(item.name, lang) || 'TasbihKu';
  const target = precomputedTarget ?? (await selectQrShareTarget(item, pageIndex, getShareBaseUrl(), qrScope));
  const totalPages = Math.max(1, pages.length);
  const qrMode = totalPages === 1 && target.qrMode === 'page' ? 'full' : target.qrMode;
  const page = pages[pageIndex] ?? { arabic: '', translation: '', reference: '', target: 33 };
  const { renderDzikirShareCard } = await import('./dzikir-share-card.js');
  const rendered = await renderDzikirShareCard({
    title,
    arabic: page.arabic ? String(page.arabic) : '',
    translation: getLocalizedText(page.translation, lang),
    reference: getLocalizedText(page.reference, lang),
    target: Number(page.target) || 33,
    pageNumber: pageIndex + 1,
    totalPages,
    qrUrl: target.qrUrl,
    qrEcc: target.ecc,
    qrMode,
    brandTitle: 'TasbihKu',
    importLabel: cardImportLabel(qrMode, pageIndex + 1, totalPages)
  });
  return { blob: rendered.blob, target, qrMode, pageIndex };
}

export function buildShareCaption(item: EncodableDzikir, pageIndex: number, lang: 'id' | 'en'): string {
  const pages = item.pages || [];
  const idx = Math.max(0, Math.min(pageIndex, Math.max(0, pages.length - 1)));
  const page = pages[idx];
  if (!page) return '';
  const title = getLocalizedText(item.name, lang);
  const target = Math.max(1, Number(page.target) || 1);
  const header =
    pages.length > 1
      ? `${title} (${idx + 1}/${pages.length} • ${target}x)`
      : target > 1
        ? `${title} (${target}x)`
        : title;
  const arabic = page.arabic ? String(page.arabic).trim() : '';
  const translation = getLocalizedText(page.translation, lang).trim();
  const reference = getLocalizedText(page.reference, lang).trim();
  return [header, arabic, translation ? `"${translation}"` : '', reference].filter(Boolean).join('\n\n');
}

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
  if (!copied && inputId) {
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

export async function copyShareCaption(): Promise<void> {
  const s = shareModalState.value;
  if (s.itemId === null) return;
  const item = state.customList.find((i) => String(i.id) === String(s.itemId));
  if (!item) return;
  const lang = state.language === 'en' ? 'en' : 'id';
  const caption = buildShareCaption(item, s.pageIndex, lang);
  await copyShareText(caption, '', 'toast_caption_copied');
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

export async function shareAllCardPages(): Promise<void> {
  const s = shareModalState.value;
  if (!s.open || s.itemId === null || s.sharingAll || s.totalPages <= 1) return;
  const item = state.customList.find((i) => String(i.id) === String(s.itemId));
  if (
    !item ||
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof File !== 'function'
  ) {
    return;
  }
  const lang = state.language === 'en' ? 'en' : 'id';
  const count = Math.min(item.pages?.length ?? 0, MAX_CAROUSEL_SHARE_PAGES);
  shareModalState.value = { ...shareModalState.value, sharingAll: true };
  try {
    const files: File[] = [];
    for (let i = 0; i < count; i++) {
      if (!shareModalState.value.open || String(shareModalState.value.itemId) !== String(s.itemId)) return;
      const res = await renderPageCardBlob(item, i, shareModalState.value.qrScope, lang);
      files.push(new File([res.blob], buildPngFilename(s.title, String(i + 1)), { type: 'image/png' }));
    }
    if (!shareModalState.value.open || files.length === 0) return;
    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files })) {
      void ports.notify.toast(t('share_all_unsupported'));
      return;
    }
    await navigator.share({ title: `TasbihKu: ${s.title}`, text: s.title, files });
  } catch (err) {
    if ((err as { name?: string } | null)?.name !== 'AbortError') void ports.notify.toast(t('share_card_error'));
  } finally {
    if (String(shareModalState.value.itemId) === String(s.itemId)) {
      shareModalState.value = { ...shareModalState.value, sharingAll: false };
    }
  }
}
