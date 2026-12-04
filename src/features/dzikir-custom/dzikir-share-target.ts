import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { importDzikirFromRawText, openReceiveDzikirModal, setReceiveTab } from './dzikir-receive.logic.js';
import { importDzikirFromImageFiles, MAX_BATCH_QR_FILES } from './dzikir-receive-batch.js';
import { ALLOWED_QR_IMAGE_TYPES, MAX_IMAGE_FILE_BYTES, patchReceiveState } from './dzikir-share.store.js';

export const SHARE_INBOX_CACHE = 'tasbihku-share-inbox';
export const SHARE_INBOX_PREFIX = '/__share-inbox__/';
export const SHARE_INBOX_TTL_MS = 5 * 60 * 1000;

interface ShareInboxMeta {
  createdAt?: unknown;
  count?: unknown;
  title?: unknown;
  text?: unknown;
  url?: unknown;
}

export async function handleShareTargetInbox(): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  let meta: ShareInboxMeta | null = null;
  const files: File[] = [];

  try {
    const inbox = await caches.open(SHARE_INBOX_CACHE);
    const metaRes = await inbox.match(`${SHARE_INBOX_PREFIX}meta.json`);
    if (!metaRes) return false;
    meta = (await metaRes.json()) as ShareInboxMeta;
    const count = Math.min(MAX_BATCH_QR_FILES, Math.max(0, Number(meta?.count) || 0));
    for (let i = 0; i < count; i++) {
      const fileRes = await inbox.match(`${SHARE_INBOX_PREFIX}file-${i}`);
      if (!fileRes) continue;
      const mime = (fileRes.headers.get('Content-Type') || '').toLowerCase();
      if (!ALLOWED_QR_IMAGE_TYPES.has(mime)) continue;
      const blob = await fileRes.blob();
      if (blob.size <= 0 || blob.size > MAX_IMAGE_FILE_BYTES) continue;
      const rawName = fileRes.headers.get('X-Share-Filename') || `card-${i}.png`;
      let name = `card-${i}.png`;
      try {
        name = decodeURIComponent(rawName);
      } catch {
        name = `card-${i}.png`;
      }
      files.push(new File([blob], name, { type: mime }));
    }
  } catch {
    return false;
  } finally {
    await caches.delete(SHARE_INBOX_CACHE).catch(() => {});
  }

  const createdAt = typeof meta?.createdAt === 'number' ? meta.createdAt : 0;
  if (!createdAt || Date.now() - createdAt > SHARE_INBOX_TTL_MS) return false;

  if (files.length > 0) {
    openReceiveDzikirModal();
    await importDzikirFromImageFiles(files);
    return true;
  }

  const combined = [meta?.text, meta?.url]
    .map((v) => (typeof v === 'string' ? v.trim() : ''))
    .filter(Boolean)
    .join('\n');
  if (combined) {
    openReceiveDzikirModal();
    setReceiveTab('link');
    patchReceiveState({ inputText: combined });
    return await importDzikirFromRawText(combined);
  }

  void ports.notify.toast(t('receive_share_target_empty'));
  return false;
}
