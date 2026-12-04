import { decodeQrFromCanvas } from './dzikir-qr-scanner.js';

const CAMERA_SCAN_INTERVAL_MS = 220;
const CAMERA_INVALID_DELAY_MS = 450;
const CAMERA_MAX_SIDE = 960;

export type CameraScannerErrorKind = 'unsupported' | 'permission' | 'failed';

export interface CameraScannerHandle {
  stop: () => void;
  hasTorch: boolean;
  setTorch: (enabled: boolean) => Promise<boolean>;
}

type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean };
type TorchConstraint = MediaTrackConstraintSet & { torch?: boolean };

const NOOP_HANDLE: CameraScannerHandle = {
  stop: () => {},
  hasTorch: false,
  setTorch: async () => false
};

export async function startCameraQrScanner(
  videoEl: HTMLVideoElement,
  handlers: {
    onDetect: (rawText: string) => Promise<boolean> | boolean;
    onError: (kind: CameraScannerErrorKind) => void;
  }
): Promise<CameraScannerHandle> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    handlers.onError('unsupported');
    return NOOP_HANDLE;
  }
  let stopped = false;
  let timerId: number | null = null;
  let stream: MediaStream | null = null;
  let passIdx = 0;
  const canvas = document.createElement('canvas');

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    if (timerId !== null) window.clearTimeout(timerId);
    timerId = null;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    videoEl.pause();
    videoEl.srcObject = null;
    canvas.width = 0;
    canvas.height = 0;
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    if (stopped) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
      return { ...NOOP_HANDLE, stop };
    }
    videoEl.srcObject = stream;
    await videoEl.play().catch(() => {});
  } catch (err) {
    stop();
    const name = (err as { name?: string } | null)?.name ?? '';
    handlers.onError(name === 'NotAllowedError' || name === 'PermissionDeniedError' ? 'permission' : 'failed');
    return { ...NOOP_HANDLE, stop };
  }

  const videoTrack = stream.getVideoTracks()[0];
  const hasTorch = Boolean(
    videoTrack &&
      typeof videoTrack.getCapabilities === 'function' &&
      typeof videoTrack.applyConstraints === 'function' &&
      (videoTrack.getCapabilities() as TorchCapabilities).torch
  );
  const setTorch = async (enabled: boolean): Promise<boolean> => {
    if (stopped || !hasTorch || !videoTrack) return false;
    try {
      const advanced: TorchConstraint[] = [{ torch: enabled }];
      await videoTrack.applyConstraints({ advanced });
      return true;
    } catch {
      return false;
    }
  };

  const tick = async (): Promise<void> => {
    if (stopped) return;
    let nextDelay = CAMERA_SCAN_INTERVAL_MS;
    try {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        const useCrop = passIdx++ % 2 === 1 && vw >= 300 && vh >= 300;
        const sx = useCrop ? Math.floor(vw * 0.2) : 0;
        const sy = useCrop ? Math.floor(vh * 0.2) : 0;
        const sw = useCrop ? Math.floor(vw * 0.6) : vw;
        const sh = useCrop ? Math.floor(vh * 0.6) : vh;
        const scale = Math.min(1, CAMERA_MAX_SIDE / Math.max(sw, sh));
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          const hit = await decodeQrFromCanvas(canvas);
          if (hit && !stopped) {
            const accepted = await Promise.resolve(handlers.onDetect(hit));
            if (accepted && !stopped) {
              stop();
              return;
            }
            nextDelay = CAMERA_INVALID_DELAY_MS;
          }
        }
      }
    } catch {
      /* continue scanning */
    }
    if (!stopped) timerId = window.setTimeout(() => void tick(), nextDelay);
  };
  timerId = window.setTimeout(() => void tick(), CAMERA_SCAN_INTERVAL_MS);
  return { stop, hasTorch, setTorch };
}
