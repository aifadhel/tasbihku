import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { getLocalizedText, t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import type { CardFormat, CardTheme } from './dzikir-card-presets.js';
import { INITIAL_SHARE_MODAL, patchShareState, shareModalState } from './dzikir-share.store.js';
import { buildPngFilename, cardImportLabel, copyShareText, renderPageCardBlob } from './dzikir-share-actions.js';
import {
  clearShareSessionCaches,
  getCachedShareBlob,
  makeShareCacheKey,
  resolveSessionQrTarget,
  setCachedShareBlob,
  triggerCarouselAction
} from './dzikir-share-carousel.js';
import type { QrScopePreference } from './dzikir-share-compact.js';

export { cardImportLabel, triggerCarouselAction };

let renderSeq = 0;

function revokeUrl(url: string): void {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
}

interface RenderOpts {
  qrScope: QrScopePreference;
  format: CardFormat;
  theme: CardTheme;
  showLatin: boolean;
}

async function renderShareCardForPage(id: string | number, requestedPage: number, opts?: RenderOpts): Promise<void> {
  const seq = ++renderSeq;
  const item = state.customList.find((i) => String(i.id) === String(id));
  if (!item) return;
  const cur = shareModalState.value;
  const o: RenderOpts = opts ?? {
    qrScope: cur.qrScope,
    format: cur.format,
    theme: cur.theme,
    showLatin: cur.showLatin
  };
  const pages = item.pages || [];
  const pageIndex = Math.max(0, Math.min(requestedPage, Math.max(0, pages.length - 1)));
  const lang = state.language === 'en' ? 'en' : 'id';
  const hasLatin = Boolean(pages[pageIndex]?.latin && String(pages[pageIndex].latin).trim());
  const effectiveLatin = hasLatin && o.showLatin;

  patchShareState({ pageIndex, ...o, hasLatin, rendering: true, error: '' });
  try {
    const target = await resolveSessionQrTarget(item, id, pageIndex, o.qrScope);
    if (seq !== renderSeq || !shareModalState.value.open) return;
    const totalPages = Math.max(1, pages.length);
    const qrMode = totalPages === 1 && target.qrMode === 'page' ? 'full' : target.qrMode;
    patchShareState({ url: target.fullUrl, code: target.fullToken, qrMode, canQrFitAll: target.canQrFitAll });

    const key = makeShareCacheKey(pageIndex, o.qrScope, o.format, o.theme, effectiveLatin);
    const cached = getCachedShareBlob(key);
    let blob: Blob;
    let truncated: boolean;
    if (cached) {
      blob = cached.blob;
      truncated = cached.truncated;
    } else {
      const rendered = await renderPageCardBlob(item, pageIndex, o.qrScope, lang, {
        format: o.format,
        theme: o.theme,
        showLatin: effectiveLatin,
        precomputedTarget: target
      });
      if (seq !== renderSeq || !shareModalState.value.open) return;
      blob = rendered.blob;
      truncated = rendered.truncated;
      setCachedShareBlob(key, blob, truncated);
    }

    revokeUrl(shareModalState.value.previewUrl);
    const previewUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(blob) : '';
    patchShareState({ rendering: false, error: '', truncated, previewUrl, cardBlob: blob });
  } catch (err) {
    console.error('Failed to render share card:', err);
    if (seq !== renderSeq || !shareModalState.value.open) return;
    patchShareState({ rendering: false, error: t('share_card_error'), cardBlob: null });
  }
}

export async function shareCustomDzikir(id: string | number, initialPageIndex = 0): Promise<void> {
  const item = state.customList.find((i) => String(i.id) === String(id));
  if (!item) return;
  const pages = item.pages || [];
  const safePage = Math.max(0, Math.min(initialPageIndex, Math.max(0, pages.length - 1)));
  const title = getLocalizedText(item.name, state.language || 'id');
  revokeUrl(shareModalState.value.previewUrl);
  clearShareSessionCaches();
  shareModalState.value = {
    ...INITIAL_SHARE_MODAL,
    open: true,
    itemId: id,
    title,
    pageIndex: safePage,
    totalPages: pages.length,
    hasLatin: Boolean(pages[safePage]?.latin && String(pages[safePage].latin).trim()),
    rendering: true
  };
  registerModalOpen('share-dzikir-modal', closeShareDzikirModal);
  await renderShareCardForPage(id, safePage);
}

export function stepSharePage(delta: number): void {
  const s = shareModalState.value;
  if (!s.open || s.itemId === null || s.totalPages <= 1) return;
  const next = Math.max(0, Math.min(s.totalPages - 1, s.pageIndex + delta));
  if (next !== s.pageIndex) void renderShareCardForPage(s.itemId, next);
}

function updateCardOption(patch: Partial<RenderOpts>): void {
  const s = shareModalState.value;
  if (!s.open || s.itemId === null) return;
  const next: RenderOpts = {
    qrScope: patch.qrScope ?? s.qrScope,
    format: patch.format ?? s.format,
    theme: patch.theme ?? s.theme,
    showLatin: patch.showLatin ?? s.showLatin
  };
  shareModalState.value = { ...s, carouselStatus: 'idle', preparedFiles: null };
  void renderShareCardForPage(s.itemId, s.pageIndex, next);
}

export const setShareQrScope = (qrScope: QrScopePreference): void => updateCardOption({ qrScope });
export const setShareCardFormat = (format: CardFormat): void => updateCardOption({ format });
export const setShareCardTheme = (theme: CardTheme): void => updateCardOption({ theme });
export const toggleShareLatin = (): void => updateCardOption({ showLatin: !shareModalState.value.showLatin });
export const retryShareCardRender = (): void => {
  const s = shareModalState.value;
  if (s.open && s.itemId !== null) void renderShareCardForPage(s.itemId, s.pageIndex);
};

export function downloadShareCardPng(): void {
  const s = shareModalState.value;
  if (!s.cardBlob || typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return;
  const href = URL.createObjectURL(s.cardBlob);
  const a = document.createElement('a');
  a.href = href;
  a.download = buildPngFilename(s.title, s.totalPages > 1 ? `p${s.pageIndex + 1}` : '');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => revokeUrl(href), 1000);
  void ports.notify.toast(t('toast_card_downloaded'));
}

export function canShareCardFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File !== 'function')
    return false;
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
    const suffix = s.totalPages > 1 ? `p${s.pageIndex + 1}` : '';
    const file = new File([s.cardBlob], buildPngFilename(s.title, suffix), { type: 'image/png' });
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
  clearShareSessionCaches();
  shareModalState.value = { ...INITIAL_SHARE_MODAL };
  registerModalClose('share-dzikir-modal', fromPopstate);
}

export const copyShareLink = (): Promise<void> =>
  copyShareText(shareModalState.value.url, 'share-link-input', 'toast_share_link_copied');
export const copyShareCode = (): Promise<void> =>
  copyShareText(shareModalState.value.code, 'share-code-input', 'toast_share_code_copied');
