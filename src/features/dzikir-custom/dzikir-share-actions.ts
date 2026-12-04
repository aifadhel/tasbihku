import { ports } from '../../app/ports.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import type { CardFormat, CardTheme } from './dzikir-card-presets.js';
import { shareModalState } from './dzikir-share.store.js';
import type { EncodableDzikir } from './dzikir-share-codec.js';
import {
  type QrScopePreference,
  type QrShareMode,
  type QrShareTarget,
  selectQrShareTarget
} from './dzikir-share-compact.js';

export interface RenderBlobOptions {
  format: CardFormat;
  theme: CardTheme;
  showLatin: boolean;
  precomputedTarget?: QrShareTarget;
}

export interface RenderedPageBlob {
  blob: Blob;
  target: QrShareTarget;
  qrMode: QrShareMode;
  pageIndex: number;
  truncated: boolean;
}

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
  opts: Partial<RenderBlobOptions> = {}
): Promise<RenderedPageBlob> {
  const pages = item.pages || [];
  const pageIndex = Math.max(0, Math.min(requestedPage, Math.max(0, pages.length - 1)));
  const title = getLocalizedText(item.name, lang) || 'TasbihKu';
  const target = opts.precomputedTarget ?? (await selectQrShareTarget(item, pageIndex, getShareBaseUrl(), qrScope));
  const totalPages = Math.max(1, pages.length);
  const qrMode = totalPages === 1 && target.qrMode === 'page' ? 'full' : target.qrMode;
  const page = pages[pageIndex] ?? { arabic: '', latin: '', translation: '', reference: '', target: 33 };
  const { renderDzikirShareCard } = await import('./dzikir-share-card.js');
  const rendered = await renderDzikirShareCard({
    title,
    arabic: page.arabic ? String(page.arabic) : '',
    latin: opts.showLatin ? String(page.latin ?? '') : undefined,
    translation: getLocalizedText(page.translation, lang),
    reference: getLocalizedText(page.reference, lang),
    target: Number(page.target) || 33,
    pageNumber: pageIndex + 1,
    totalPages,
    qrUrl: target.qrUrl,
    qrEcc: target.ecc,
    qrMode,
    brandTitle: 'TasbihKu',
    importLabel: cardImportLabel(qrMode, pageIndex + 1, totalPages),
    format: opts.format ?? 'feed',
    theme: opts.theme ?? 'emerald'
  });
  return { blob: rendered.blob, target, qrMode, pageIndex, truncated: rendered.truncated };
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
      ? `${title} (${idx + 1}/${pages.length} \u2022 ${target}x)`
      : target > 1
        ? `${title} (${target}x)`
        : title;
  const arabic = page.arabic ? String(page.arabic).trim() : '';
  const translation = getLocalizedText(page.translation, lang).trim();
  const reference = getLocalizedText(page.reference, lang).trim();
  return [header, arabic, translation ? `"${translation}"` : '', reference].filter(Boolean).join('\n\n');
}
export function buildFullShareTextWithLink(item: EncodableDzikir, fullUrl: string, lang: 'id' | 'en'): string {
  const pages = item.pages || [];
  const title = getLocalizedText(item.name, lang);
  const blocks = pages.map((page, idx) => {
    const target = Math.max(1, Number(page.target) || 1);
    const prefix = pages.length > 1 ? `${idx + 1}. ` : '';
    const ar = page.arabic ? String(page.arabic).trim() : '';
    const tr = getLocalizedText(page.translation, lang).trim();
    const ref = getLocalizedText(page.reference, lang).trim();
    return [`${prefix}${target}x`, ar, tr ? `"${tr}"` : '', ref].filter(Boolean).join('\n');
  });
  return [title, ...blocks, fullUrl].filter(Boolean).join('\n\n');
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
    // Fallback selection below when clipboard permission is unavailable.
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
      // Leave value selected for system copy action.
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
  await copyShareText(buildShareCaption(item, s.pageIndex, lang), '', 'toast_caption_copied');
}
export async function copyFullTextWithLink(): Promise<void> {
  const s = shareModalState.value;
  if (s.itemId === null || !s.url) return;
  const item = state.customList.find((i) => String(i.id) === String(s.itemId));
  if (!item) return;
  const lang = state.language === 'en' ? 'en' : 'id';
  await copyShareText(buildFullShareTextWithLink(item, s.url, lang), '', 'toast_full_text_copied');
}

export function canCopyCardImage(): boolean {
  return typeof ClipboardItem === 'function' && Boolean(navigator?.clipboard?.write);
}

export function copyCardImage(): Promise<void> {
  const blob = shareModalState.value.cardBlob;
  if (!blob || !canCopyCardImage()) return Promise.resolve();
  try {
    const item = new ClipboardItem({ 'image/png': Promise.resolve(blob) });
    return navigator.clipboard
      .write([item])
      .then(() => void ports.notify.toast(t('toast_image_copied')))
      .catch(() => void ports.notify.toast(t('toast_image_copy_failed')));
  } catch {
    void ports.notify.toast(t('toast_image_copy_failed'));
    return Promise.resolve();
  }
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
