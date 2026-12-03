interface NativeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

type NativeDetectorCtor = new (opts?: { formats?: string[] }) => NativeDetectorLike;

const MAX_IMAGE_FILE_BYTES = 25 * 1024 * 1024;
const MAX_DECODE_SIDE = 1400;
const CAMERA_SCAN_INTERVAL_MS = 220;

export type CameraScannerErrorKind = 'unsupported' | 'permission' | 'failed';
export interface CameraScannerHandle {
  stop: () => void;
}

async function detectWithNativeBarcode(canvas: HTMLCanvasElement): Promise<string | null> {
  const ctor = (globalThis as { BarcodeDetector?: NativeDetectorCtor }).BarcodeDetector;
  if (typeof ctor !== 'function') return null;
  try {
    const detector = new ctor({ formats: ['qr_code'] });
    const hits = await detector.detect(canvas);
    for (const hit of hits) if (hit.rawValue) return hit.rawValue;
  } catch {
    return null;
  }
  return null;
}

async function decodeWithJsFallback(canvas: HTMLCanvasElement): Promise<string | null> {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width <= 0 || canvas.height <= 0) return null;
  const { decodeQR } = await import('qr/decode.js');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  try {
    return decodeQR({ width: imgData.width, height: imgData.height, data: imgData.data }) || null;
  } catch {
    return null;
  }
}

export async function decodeQrFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  return (await detectWithNativeBarcode(canvas)) ?? decodeWithJsFallback(canvas);
}

function drawRegionToCanvas(
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxSide: number
): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(sw, sh, 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function loadImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, cleanup: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  if (!file || file.size > MAX_IMAGE_FILE_BYTES) throw new Error('File too large or missing');
  const loaded = await loadImageSource(file);
  try {
    const directHit = await decodeQrFromCanvas(
      drawRegionToCanvas(loaded.source, 0, 0, loaded.width, loaded.height, MAX_DECODE_SIDE)
    );
    if (directHit) return directHit;

    // Lower-right crop helps recover QR from compressed phone screenshots of a 4:5 card
    const cropX = Math.floor(loaded.width * 0.45);
    const cropY = Math.floor(loaded.height * 0.52);
    const cropW = loaded.width - cropX;
    const cropH = loaded.height - cropY;
    if (cropW >= 120 && cropH >= 120) {
      return await decodeQrFromCanvas(drawRegionToCanvas(loaded.source, cropX, cropY, cropW, cropH, 900));
    }
    return null;
  } finally {
    loaded.cleanup();
  }
}

export async function startCameraQrScanner(
  videoEl: HTMLVideoElement,
  handlers: {
    onDetect: (rawText: string) => void;
    onError: (kind: CameraScannerErrorKind) => void;
  }
): Promise<CameraScannerHandle> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    handlers.onError('unsupported');
    return { stop: () => {} };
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
      return { stop };
    }
    videoEl.srcObject = stream;
    await videoEl.play().catch(() => {});
  } catch (err) {
    stop();
    const name = (err as { name?: string } | null)?.name ?? '';
    handlers.onError(name === 'NotAllowedError' || name === 'PermissionDeniedError' ? 'permission' : 'failed');
    return { stop };
  }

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
  return { stop };
}
