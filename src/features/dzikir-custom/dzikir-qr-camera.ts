import { decodeQrFromCanvas } from './dzikir-qr-scanner.js';

const CAMERA_SCAN_INTERVAL_MS = 220;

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
    onDetect: (rawText: string) => void;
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

  const canvas = document.createElement('canvas');
  const tick = async (): Promise<void> => {
    if (stopped) return;
    try {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        const scale = Math.min(1, 720 / Math.max(videoEl.videoWidth, videoEl.videoHeight));
        canvas.width = Math.max(1, Math.round(videoEl.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(videoEl.videoHeight * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          const hit = await decodeQrFromCanvas(canvas);
          if (hit && !stopped) {
            stop();
            handlers.onDetect(hit);
            return;
          }
        }
      }
    } catch {
      /* continue scanning */
    }
    if (!stopped) timerId = window.setTimeout(() => void tick(), CAMERA_SCAN_INTERVAL_MS);
  };
  timerId = window.setTimeout(() => void tick(), CAMERA_SCAN_INTERVAL_MS);
  return { stop, hasTorch, setTorch };
}
