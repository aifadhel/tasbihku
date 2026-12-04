import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import type { CardFormat, CardTheme } from './dzikir-card-presets.js';
import { shareModalState } from './dzikir-share.store.js';
import { buildPngFilename, getShareBaseUrl, renderPageCardBlob } from './dzikir-share-actions.js';
import type { EncodableDzikir } from './dzikir-share-codec.js';
import { type QrScopePreference, type QrShareTarget, selectQrShareTarget } from './dzikir-share-compact.js';

const MAX_CAROUSEL_SHARE_PAGES = 10;
const BLOB_CACHE_MAX = 10;

interface CachedBlobEntry {
  blob: Blob;
  truncated: boolean;
}

const blobCache = new Map<string, CachedBlobEntry>();
let cachedFull: { itemId: string; fullToken: string; fullUrl: string; canQrFitAll: boolean } | null = null;

export function clearShareSessionCaches(): void {
  blobCache.clear();
  cachedFull = null;
}

export const makeShareCacheKey = (
  pageIndex: number,
  qrScope: QrScopePreference,
  format: CardFormat,
  theme: CardTheme,
  latin: boolean
): string => `${pageIndex}:${qrScope}:${format}:${theme}:${latin ? 1 : 0}`;

export function getCachedShareBlob(key: string): CachedBlobEntry | undefined {
  const hit = blobCache.get(key);
  if (!hit) return undefined;
  blobCache.delete(key);
  blobCache.set(key, hit);
  return hit;
}

export function setCachedShareBlob(key: string, blob: Blob, truncated: boolean): void {
  if (blobCache.has(key)) blobCache.delete(key);
  else if (blobCache.size >= BLOB_CACHE_MAX) {
    const oldest = blobCache.keys().next().value;
    if (oldest !== undefined) blobCache.delete(oldest);
  }
  blobCache.set(key, { blob, truncated });
}

export async function resolveSessionQrTarget(
  item: EncodableDzikir,
  itemId: string | number,
  pageIndex: number,
  qrScope: QrScopePreference
): Promise<QrShareTarget> {
  const totalPages = Math.max(1, (item.pages || []).length);
  if (
    cachedFull &&
    cachedFull.itemId === String(itemId) &&
    (qrScope === 'auto' || totalPages <= 1) &&
    cachedFull.canQrFitAll
  ) {
    return {
      fullToken: cachedFull.fullToken,
      fullUrl: cachedFull.fullUrl,
      qrUrl: cachedFull.fullUrl,
      qrMode: 'full',
      ecc: 'medium',
      canQrFitAll: true
    };
  }
  const target = await selectQrShareTarget(item, pageIndex, getShareBaseUrl(), qrScope);
  cachedFull = {
    itemId: String(itemId),
    fullToken: target.fullToken,
    fullUrl: target.fullUrl,
    canQrFitAll: target.canQrFitAll
  };
  return target;
}

export async function prepareCarouselCards(): Promise<void> {
  const s = shareModalState.value;
  if (!s.open || s.itemId === null || s.carouselStatus === 'preparing' || s.totalPages <= 1) return;
  const item = state.customList.find((i) => String(i.id) === String(s.itemId));
  if (!item) return;
  const snap = {
    itemId: s.itemId,
    title: s.title,
    qrScope: s.qrScope,
    format: s.format,
    theme: s.theme,
    showLatin: s.showLatin
  };
  const lang = state.language === 'en' ? 'en' : 'id';
  const pages = item.pages ?? [];
  const count = Math.min(pages.length, MAX_CAROUSEL_SHARE_PAGES);
  shareModalState.value = {
    ...shareModalState.value,
    carouselStatus: 'preparing',
    sharingAll: true,
    carouselProgress: 0,
    carouselTotal: count,
    preparedFiles: null
  };
  try {
    const files: File[] = [];
    for (let i = 0; i < count; i++) {
      const cur = shareModalState.value;
      if (
        !cur.open ||
        String(cur.itemId) !== String(snap.itemId) ||
        cur.format !== snap.format ||
        cur.theme !== snap.theme ||
        cur.showLatin !== snap.showLatin ||
        cur.qrScope !== snap.qrScope
      ) {
        return;
      }
      const hasLatin = Boolean(pages[i]?.latin && String(pages[i]?.latin).trim());
      const useLatin = snap.showLatin && hasLatin;
      const key = makeShareCacheKey(i, snap.qrScope, snap.format, snap.theme, useLatin);
      let entry = getCachedShareBlob(key);
      if (!entry) {
        const res = await renderPageCardBlob(item, i, snap.qrScope, lang, {
          format: snap.format,
          theme: snap.theme,
          showLatin: useLatin
        });
        entry = { blob: res.blob, truncated: res.truncated };
        setCachedShareBlob(key, entry.blob, entry.truncated);
      }
      files.push(new File([entry.blob], buildPngFilename(snap.title, `p${i + 1}`), { type: 'image/png' }));
      shareModalState.value = { ...shareModalState.value, carouselProgress: i + 1 };
    }
    if (!shareModalState.value.open || files.length === 0) return;
    shareModalState.value = {
      ...shareModalState.value,
      carouselStatus: 'ready',
      sharingAll: false,
      preparedFiles: files
    };
  } catch {
    shareModalState.value = {
      ...shareModalState.value,
      carouselStatus: 'idle',
      sharingAll: false,
      preparedFiles: null
    };
    void ports.notify.toast(t('share_card_error'));
  }
}

export function sendPreparedCarouselCards(): void {
  const s = shareModalState.value;
  const files = s.preparedFiles;
  if (!s.open || !files?.length || typeof navigator?.share !== 'function') return;
  if (typeof navigator.canShare === 'function' && !navigator.canShare({ files })) {
    void ports.notify.toast(t('share_all_unsupported'));
    shareModalState.value = { ...shareModalState.value, carouselStatus: 'idle', preparedFiles: null };
    return;
  }
  void navigator
    .share({ title: `TasbihKu: ${s.title}`, text: s.title, files })
    .catch((err) => {
      if ((err as { name?: string } | null)?.name !== 'AbortError') void ports.notify.toast(t('share_card_error'));
    })
    .finally(() => {
      if (shareModalState.value.preparedFiles === files) {
        shareModalState.value = { ...shareModalState.value, carouselStatus: 'idle', preparedFiles: null };
      }
    });
}

export function triggerCarouselAction(): void {
  if (shareModalState.value.carouselStatus === 'ready') sendPreparedCarouselCards();
  else void prepareCarouselCards();
}
