import { isAllowedRasterImage, MAX_IMAGE_FILE_BYTES } from './dzikir-share.store.js';

interface NativeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

type NativeDetectorCtor = new (opts?: { formats?: string[] }) => NativeDetectorLike;

const MAX_DECODE_SIDE = 1400;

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

function stretchContrastInPlace(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width <= 0 || canvas.height <= 0) return false;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = imgData;
  let minL = 255;
  let maxL = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round((data[i] ?? 0) * 0.299 + (data[i + 1] ?? 0) * 0.587 + (data[i + 2] ?? 0) * 0.114);
    if (lum < minL) minL = lum;
    if (lum > maxL) maxL = lum;
  }
  const span = maxL - minL;
  if (span < 12) return false;
  const scale = 255 / span;
  for (let i = 0; i < data.length; i += 4) {
    const lum = (data[i] ?? 0) * 0.299 + (data[i + 1] ?? 0) * 0.587 + (data[i + 2] ?? 0) * 0.114;
    const v = Math.max(0, Math.min(255, Math.round((lum - minL) * scale)));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
  ctx.putImageData(imgData, 0, 0);
  return true;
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

async function tryRegion(
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxSide: number,
  enhanceContrast: boolean
): Promise<string | null> {
  if (sw < 80 || sh < 80) return null;
  const canvas = drawRegionToCanvas(source, sx, sy, sw, sh, maxSide);
  try {
    const hit = await decodeQrFromCanvas(canvas);
    if (hit) return hit;
    if (!enhanceContrast || !stretchContrastInPlace(canvas)) return null;
    return await decodeQrFromCanvas(canvas);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  if (!isAllowedRasterImage(file) || file.size > MAX_IMAGE_FILE_BYTES) {
    throw new Error('Unsupported image format or file too large');
  }
  const { source, width, height, cleanup } = await loadImageSource(file);
  try {
    const square = Math.min(width, height);
    const passes: Array<readonly [number, number, number, number, number, boolean]> = [
      [0, 0, width, height, MAX_DECODE_SIDE, false],
      [
        Math.floor(width * 0.45),
        Math.floor(height * 0.52),
        Math.ceil(width * 0.55),
        Math.ceil(height * 0.48),
        900,
        true
      ]
    ];
    if (height > width * 1.35) {
      passes.push([
        Math.floor(width * 0.35),
        Math.floor(height * 0.34),
        Math.ceil(width * 0.65),
        Math.ceil(height * 0.46),
        900,
        true
      ]);
    }
    passes.push([Math.floor((width - square) / 2), Math.floor((height - square) / 2), square, square, 1000, true]);

    for (const [sx, sy, sw, sh, maxSide, enhance] of passes) {
      const hit = await tryRegion(source, sx, sy, sw, sh, maxSide, enhance);
      if (hit) return hit;
    }
    return null;
  } finally {
    cleanup();
  }
}
