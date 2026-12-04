import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import { cancelReceiveBatchScan } from './dzikir-receive.logic.js';
import { importDzikirFromImageFiles } from './dzikir-receive-batch.js';
import { DzikirReceiveCameraPanel } from './dzikir-receive-camera.ui.js';
import type { ReceiveModalState } from './dzikir-share.store.js';

export function DzikirReceiveScannerPanel({ recv }: { recv: ReceiveModalState }): JSX.Element {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropzoneRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const zone = dropzoneRef.current;
    if (!zone || typeof zone.addEventListener !== 'function') return;
    const onDragOver = (e: Event): void => {
      e.preventDefault();
      setDragging(true);
    };
    const onDragLeave = (): void => setDragging(false);
    const onDrop = (e: Event): void => {
      e.preventDefault();
      setDragging(false);
      const files = (e as DragEvent).dataTransfer?.files;
      if (files && files.length > 0) void importDzikirFromImageFiles(files);
    };
    zone.addEventListener('dragover', onDragOver);
    zone.addEventListener('dragleave', onDragLeave);
    zone.addEventListener('drop', onDrop);
    return () => {
      zone.removeEventListener('dragover', onDragOver);
      zone.removeEventListener('dragleave', onDragLeave);
      zone.removeEventListener('drop', onDrop);
    };
  }, []);

  useEffect(() => {
    const pasteAllowed = recv.open && recv.view === 'input' && recv.activeTab === 'image';
    if (!pasteAllowed || typeof document?.addEventListener !== 'function') return;
    const onPaste = (e: ClipboardEvent): void => {
      const imgs: File[] = [];
      for (const item of e.clipboardData?.items ?? []) {
        if (!item.type.startsWith('image/')) continue;
        const file = item.getAsFile();
        if (file) imgs.push(file);
      }
      if (imgs.length > 0) {
        e.preventDefault();
        void importDzikirFromImageFiles(imgs);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [recv.open, recv.view, recv.activeTab]);

  return (
    <>
      <div role="tabpanel" id="recv-panel-image" aria-labelledby="recv-tab-image" hidden={recv.activeTab !== 'image'}>
        <p class="dzikir-share-sub">{t('receive_image_prompt')}</p>
        <div ref={dropzoneRef} class={`dzikir-dropzone${dragging ? ' dragging' : ''}`}>
          <input
            ref={fileInputRef}
            id="receive-qr-file"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            class="dzikir-sr-only"
            onChange={(e) => {
              const input = e.currentTarget as HTMLInputElement;
              if (input.files && input.files.length > 0) void importDzikirFromImageFiles(input.files);
              input.value = '';
            }}
          />
          {recv.imagePreviewUrl && (
            <img src={recv.imagePreviewUrl} alt={t('receive_tab_image')} class="dzikir-recv-thumb" />
          )}
          <button
            type="button"
            class="btn btn-filled dzikir-dropzone-btn"
            disabled={recv.busy}
            onClick={() => fileInputRef.current?.click()}
          >
            {recv.busy ? t('receive_image_scanning') : t('receive_image_pick')}
          </button>
          {recv.batchProgress && (
            <div class="dzikir-recv-batch-bar" role="status" aria-live="polite">
              <span>
                {t('receive_batch_progress', {
                  current: recv.batchProgress.current,
                  total: recv.batchProgress.total
                })}
              </span>
              <button type="button" class="btn btn-text" onClick={() => cancelReceiveBatchScan()}>
                {t('receive_batch_cancel')}
              </button>
            </div>
          )}
          <span class="body-small text-sub">{t('receive_image_drop_hint')}</span>
        </div>
      </div>

      <DzikirReceiveCameraPanel recv={recv} />
    </>
  );
}
