import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../shared/i18n.js';
import type { CameraScannerHandle } from './dzikir-qr-camera.js';
import { importDzikirFromCameraScan, setReceiveError, setReceiveTab } from './dzikir-receive.logic.js';
import type { ReceiveModalState } from './dzikir-share.store.js';

export function DzikirReceiveCameraPanel({ recv }: { recv: ReceiveModalState }): JSX.Element {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<CameraScannerHandle | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const lastInvalidAtRef = useRef(0);
  const [camStatus, setCamStatus] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [invalidHint, setInvalidHint] = useState(false);
  const [camNonce, setCamNonce] = useState(0);

  const clearInvalidHint = (): void => {
    if (hintTimerRef.current !== null && typeof window !== 'undefined') window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = null;
    setInvalidHint(false);
  };

  const stopCamera = (): void => {
    clearInvalidHint();
    scannerRef.current?.stop();
    scannerRef.current = null;
    setHasTorch(false);
    setTorchOn(false);
  };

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
        const { startCameraQrScanner } = await import('./dzikir-qr-camera.js');
        if (cancelled || !videoRef.current) return;
        const handle = await startCameraQrScanner(videoRef.current, {
          onDetect: async (rawText) => {
            if (cancelled) return false;
            const ok = await importDzikirFromCameraScan(rawText);
            if (cancelled) return false;
            if (ok) {
              stopCamera();
              setCamStatus('idle');
              return true;
            }
            const now = Date.now();
            if (now - lastInvalidAtRef.current >= 2000) {
              lastInvalidAtRef.current = now;
              clearInvalidHint();
              setInvalidHint(true);
              if (typeof window !== 'undefined') {
                hintTimerRef.current = window.setTimeout(() => setInvalidHint(false), 2000);
              }
            }
            return false;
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
        setHasTorch(handle.hasTorch);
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

  const showFeed = camStatus === 'starting' || camStatus === 'active';
  const pillKey = invalidHint
    ? 'receive_camera_invalid_qr'
    : camStatus === 'starting'
      ? 'receive_camera_starting'
      : 'receive_camera_scanning_pill';

  return (
    <div role="tabpanel" id="recv-panel-camera" aria-labelledby="recv-tab-camera" hidden={recv.activeTab !== 'camera'}>
      {showFeed && <p class="dzikir-share-sub">{t('receive_camera_hint')}</p>}
      <div class="dzikir-camera-stage" hidden={!showFeed}>
        <video ref={videoRef} class="dzikir-camera-video" playsInline muted />
        {camStatus === 'active' && (
          <div class="dzikir-camera-reticle" aria-hidden="true">
            <span class="dzikir-reticle-c dzikir-reticle-tl" />
            <span class="dzikir-reticle-c dzikir-reticle-tr" />
            <span class="dzikir-reticle-c dzikir-reticle-bl" />
            <span class="dzikir-reticle-c dzikir-reticle-br" />
          </div>
        )}
        <div class="dzikir-camera-pill" role="status" aria-live="polite">
          {t(pillKey)}
        </div>
      </div>

      {camStatus === 'idle' && (
        <div class="dzikir-camera-idle">
          <span class="body-small text-sub">{t('receive_camera_idle_title')}</span>
        </div>
      )}

      <div class="dzikir-share-actions">
        {camStatus === 'active' ? (
          <>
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
            {hasTorch && (
              <button
                type="button"
                class="btn btn-tonal"
                aria-pressed={torchOn}
                onClick={() => {
                  const next = !torchOn;
                  void scannerRef.current?.setTorch(next).then((ok) => ok && setTorchOn(next));
                }}
              >
                {t('receive_camera_torch')}
              </button>
            )}
          </>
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
  );
}
