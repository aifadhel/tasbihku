import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { decodeAndValidateToken, importDzikirFromRawText, showReceivePreview } from './dzikir-receive.logic.js';
import { MAX_CUSTOM_PAGES, pageSignature } from './dzikir-receive-merge.js';
import {
  getReceiveScanSeq,
  isAllowedRasterImage,
  MAX_IMAGE_FILE_BYTES,
  nextReceiveScanSeq,
  patchReceiveState,
  receiveModalState,
  type SanitizedSharePage,
  type SanitizedSharePayload
} from './dzikir-share.store.js';
import { extractDzikirPayloadFromInput } from './dzikir-share-codec.js';

export const MAX_BATCH_QR_FILES = 20;

interface DecodedBatchItem {
  payload: SanitizedSharePayload;
  orderHint: number;
  pickerIndex: number;
}

function revokeUrl(url: string): void {
  if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
}

function inferFilenamePageNumber(name: string): number | null {
  const m = name.match(/(?:^|[-_\s(])p?(\d{1,2})\)?\.[a-z0-9]+$/i);
  if (!m?.[1]) return null;
  const n = Number.parseInt(m[1], 10);
  return n >= 1 && n <= MAX_CUSTOM_PAGES ? n : null;
}

function resolveCardOrder(payload: SanitizedSharePayload, filename: string, pickerIndex: number): number {
  if (typeof payload.pageNumber === 'number' && payload.pageNumber >= 1 && payload.pageNumber <= MAX_CUSTOM_PAGES) {
    return payload.pageNumber;
  }
  const byName = inferFilenamePageNumber(filename);
  return byName !== null ? byName : 1000 + pickerIndex;
}

function mergeBatchItems(
  items: DecodedBatchItem[],
  totalFiles: number,
  failedCount: number
): {
  merged: SanitizedSharePayload;
  notice: string;
} {
  const primary = items[0]?.payload;
  if (!primary) return { merged: { name: '', pages: [] }, notice: '' };
  const primaryKey = primary.name.trim().toLowerCase();
  const sameName: DecodedBatchItem[] = [];
  let mismatchCount = 0;

  for (const entry of items) {
    if (entry.payload.name.trim().toLowerCase() === primaryKey) sameName.push(entry);
    else mismatchCount++;
  }

  sameName.sort((a, b) => a.orderHint - b.orderHint || a.pickerIndex - b.pickerIndex);
  const seen = new Set<string>();
  const pages: SanitizedSharePage[] = [];
  let capped = false;

  for (const entry of sameName) {
    for (const page of entry.payload.pages) {
      const sig = pageSignature(page);
      if (seen.has(sig)) continue;
      if (pages.length >= MAX_CUSTOM_PAGES) {
        capped = true;
        break;
      }
      seen.add(sig);
      pages.push(page);
    }
    if (capped) break;
  }

  const usedCount = sameName.length;
  const skipped = failedCount + mismatchCount;
  const notes: string[] = [];
  if (skipped > 0) {
    notes.push(t('receive_batch_summary_skips', { used: usedCount, total: totalFiles, skipped }));
  }
  if (mismatchCount > 0) {
    notes.push(t('receive_batch_mismatch', { skipped: mismatchCount }));
  }
  if (capped) notes.push(t('receive_append_limit'));

  return { merged: { name: primary.name, pages }, notice: notes.join(' ') };
}

export async function importDzikirFromImageFiles(filesInput: FileList | readonly File[]): Promise<void> {
  const files = Array.from(filesInput).filter(Boolean);
  if (files.length === 0) return;
  if (files.length > MAX_BATCH_QR_FILES) {
    const msg = t('receive_batch_too_many');
    patchReceiveState({ busy: false, error: msg, batchProgress: null });
    void ports.notify.toast(msg);
    return;
  }

  const seq = nextReceiveScanSeq();
  revokeUrl(receiveModalState.value.imagePreviewUrl);

  if (files.length === 1) {
    const file = files[0];
    if (!file || !isAllowedRasterImage(file) || file.size > MAX_IMAGE_FILE_BYTES) {
      patchReceiveState({ imagePreviewUrl: '', busy: false, error: t('receive_image_not_found') });
      return;
    }
    const previewUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
    patchReceiveState({ imagePreviewUrl: previewUrl, busy: true, error: '', batchProgress: null });
    try {
      const { decodeQrFromImageFile } = await import('./dzikir-qr-scanner.js');
      const decoded = await decodeQrFromImageFile(file);
      if (
        seq !== getReceiveScanSeq() ||
        !receiveModalState.value.open ||
        receiveModalState.value.activeTab !== 'image'
      ) {
        return;
      }
      if (!decoded || !(await importDzikirFromRawText(decoded))) {
        patchReceiveState({ busy: false, error: t('receive_image_not_found') });
      }
    } catch {
      if (seq === getReceiveScanSeq()) patchReceiveState({ busy: false, error: t('receive_image_not_found') });
    }
    return;
  }

  patchReceiveState({ imagePreviewUrl: '', busy: true, error: '', batchProgress: { current: 0, total: files.length } });
  const collected: DecodedBatchItem[] = [];
  let failedCount = 0;

  try {
    const { decodeQrFromImageFile } = await import('./dzikir-qr-scanner.js');
    for (let i = 0; i < files.length; i++) {
      if (
        seq !== getReceiveScanSeq() ||
        !receiveModalState.value.open ||
        receiveModalState.value.activeTab !== 'image'
      ) {
        return;
      }
      patchReceiveState({ batchProgress: { current: i + 1, total: files.length } });
      const file = files[i];
      if (!file || !isAllowedRasterImage(file) || file.size > MAX_IMAGE_FILE_BYTES) {
        failedCount++;
        continue;
      }
      try {
        const rawQr = await decodeQrFromImageFile(file);
        const token = rawQr ? extractDzikirPayloadFromInput(rawQr) : null;
        const sanitized = token ? await decodeAndValidateToken(token) : null;
        if (!sanitized) {
          failedCount++;
          continue;
        }
        collected.push({
          payload: sanitized,
          orderHint: resolveCardOrder(sanitized, file.name, i),
          pickerIndex: i
        });
      } catch {
        failedCount++;
      }
    }
  } finally {
    if (seq === getReceiveScanSeq()) patchReceiveState({ batchProgress: null });
  }

  if (seq !== getReceiveScanSeq() || !receiveModalState.value.open) return;
  if (collected.length === 0) {
    patchReceiveState({ busy: false, error: t('receive_image_not_found') });
    return;
  }
  const { merged, notice } = mergeBatchItems(collected, files.length, failedCount);
  showReceivePreview(merged, notice);
}
