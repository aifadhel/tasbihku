import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import type { ReceiveModalState } from './dzikir-custom.store.js';
import type { CameraScannerHandle } from './dzikir-qr-scanner.js';
import {
  importDzikirFromImageFile,
  importDzikirFromRawText,
  setReceiveError,
  setReceiveTab
} from './dzikir-receive.logic.js';

export function DzikirReceiveScannerPanel({ recv }: { recv: ReceiveModalState }): JSX.Element {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropzoneRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<CameraScannerHandle | null>(null);
  const [dragging, setDragging] = useState(false);
  const [camStatus, setCamStatus] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [camNonce, setCamNonce] = useState(0);

  const stopCamera = (): void => {
    scannerRef.current?.stop();
    scannerRef.current = null;
  };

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
      const file = (e as DragEvent).dataTransfer?.files?.[0];
      if (file) void importDzikirFromImageFile(file);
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
      for (const item of e.clipboardData?.items ?? []) {
        if (!item.type.startsWith('image/')) continue;
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void importDzikirFromImageFile(file);
          return;
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [recv.open, recv.view, recv.activeTab]);

  useEffect(() => {
    const shouldRun = recv.open && recv.view === 'input' && recv.activeTab === 'camera';
    if (!shouldRun || !videoRef.current) {
      stopCamera();
      setCamStatus('idle');
      return;
    }
    let cancelled = false;
    setCamStatus('starting');
    setReceiveError('');

    void (async () => {
      try {
        const { startCameraQrScanner } = await import('./dzikir-qr-scanner.js');
        if (cancelled || !videoRef.current) return;
        const handle = await startCameraQrScanner(videoRef.current, {
          onDetect: (rawText) => {
            if (cancelled) return;
            stopCamera();
            setCamStatus('idle');
            void importDzikirFromRawText(rawText);
          },
          onError: (kind) => {
            if (cancelled) return;
            setCamStatus('error');
            const key =
              kind === 'permission'
                ? 'receive_camera_perm_error'
                : kind === 'unsupported'
                  ? 'receive_camera_unsupported'
                  : 'receive_camera_failed';
            setReceiveError(t(key));
          }
        });
        if (cancelled) return handle.stop();
        scannerRef.current = handle;
        setCamStatus((prev) => (prev === 'error' ? 'error' : 'active'));
      } catch {
        if (!cancelled) {
          setCamStatus('error');
          setReceiveError(t('receive_camera_failed'));
        }
      }
    })();

    const onVisibility = (): void => {
      if (typeof document !== 'undefined' && document.hidden) {
        stopCamera();
        setCamStatus('idle');
      }
    };
    document?.addEventListener?.('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document?.removeEventListener?.('visibilitychange', onVisibility);
      stopCamera();
    };
  }, [recv.open, recv.view, recv.activeTab, camNonce]);

  return (
    <>
      <div role="tabpanel" id="recv-panel-image" aria-labelledby="recv-tab-image" hidden={recv.activeTab !== 'image'}>
        <p class="dzikir-share-sub">{t('receive_image_prompt')}</p>
        <div ref={dropzoneRef} class={`dzikir-dropzone${dragging ? ' dragging' : ''}`}>
          <input
            ref={fileInputRef}
            id="receive-qr-file"
            type="file"
            accept="image/*"
            class="dzikir-sr-only"
            onChange={(e) => {
              const input = e.currentTarget as HTMLInputElement;
              const file = input.files?.[0];
              if (file) void importDzikirFromImageFile(file);
              input.value = '';
            }}
          />
          <button
            type="button"
            class="btn btn-filled dzikir-dropzone-btn"
            disabled={recv.busy}
            onClick={() => fileInputRef.current?.click()}
          >
            {recv.busy ? t('receive_image_scanning') : t('receive_image_pick')}
          </button>
          <span class="body-small text-sub">{t('receive_image_drop_hint')}</span>
        </div>
      </div>

      <div
        role="tabpanel"
        id="recv-panel-camera"
        aria-labelledby="recv-tab-camera"
        hidden={recv.activeTab !== 'camera'}
      >
        <p class="dzikir-share-sub">{t('receive_camera_hint')}</p>
        <div class="dzikir-camera-stage">
          <video ref={videoRef} class="dzikir-camera-video" playsInline muted />
          {camStatus === 'starting' && (
            <div class="dzikir-share-state dzikir-camera-overlay">{t('receive_camera_starting')}</div>
          )}
        </div>
        <div class="dzikir-share-actions">
          {camStatus === 'active' ? (
            <button
              type="button"
              class="btn btn-tonal"
              onClick={() => {
                stopCamera();
                setCamStatus('idle');
              }}
            >
              {t('receive_camera_stop')}
            </button>
          ) : (
            <button type="button" class="btn btn-filled" onClick={() => setCamNonce((n) => n + 1)}>
              {t('receive_camera_start')}
            </button>
          )}
          {camStatus === 'error' && (
            <button type="button" class="btn btn-tonal" onClick={() => setReceiveTab('image')}>
              {t('receive_tab_image')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
