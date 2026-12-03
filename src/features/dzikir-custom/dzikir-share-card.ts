import { encodeQR } from 'qr';
import {
  CARD_FONTS,
  CARD_HEIGHT,
  CARD_PALETTE,
  CARD_WIDTH,
  type ComputedCardBlock,
  computeCardTypography,
  drawRoundedBox,
  drawTasbihMark
} from './dzikir-card-layout.js';
import type { QrEccLevel, QrShareMode } from './dzikir-share-compact.js';

export interface RenderDzikirCardParams {
  title: string;
  arabic: string;
  translation: string;
  reference: string;
  target: number;
  pageNumber: number;
  totalPages: number;
  qrUrl: string | null;
  qrEcc: QrEccLevel;
  qrMode: QrShareMode;
  brandTitle: string;
  scanLabel: string;
  pageQrNote: string;
  noQrNote: string;
}

export interface RenderedDzikirCard {
  blob: Blob;
  width: number;
  height: number;
  qrMode: QrShareMode;
}

async function awaitCardFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));
  const loaders = Promise.allSettled([
    document.fonts.load('700 64px "Amiri"'),
    document.fonts.load('400 64px "Amiri Quran"'),
    document.fonts.load('600 28px "Google Sans Flex"'),
    document.fonts.ready
  ]).then(() => {});
  await Promise.race([loaders, timeout]);
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  block: ComputedCardBlock,
  y: number,
  color: string,
  rtl: boolean
): number {
  ctx.save();
  ctx.font = block.fontSpec;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  let curY = y;
  for (const line of block.lines) {
    ctx.fillText(line, CARD_WIDTH / 2, curY);
    curY += block.lineHeight;
  }
  ctx.restore();
  return curY;
}

function drawQrPlate(
  ctx: CanvasRenderingContext2D,
  qrUrl: string,
  ecc: QrEccLevel,
  rightX: number,
  centerY: number
): void {
  const matrix = encodeQR(qrUrl, 'raw', { ecc, border: 2 });
  const modules = matrix.length;
  const cellPx = Math.max(2, Math.floor(204 / modules));
  const drawSize = cellPx * modules;
  const pad = Math.max(10, cellPx * 2);
  const plateSize = drawSize + pad * 2;
  const px = rightX - plateSize;
  const py = Math.round(centerY - plateSize / 2);
  const sx = px + pad;
  const sy = py + pad;

  ctx.save();
  ctx.fillStyle = CARD_PALETTE.qrLight;
  drawRoundedBox(ctx, px, py, plateSize, plateSize, 18);
  ctx.fill();
  ctx.fillStyle = CARD_PALETTE.qrDark;
  for (let r = 0; r < modules; r++) {
    const row = matrix[r];
    if (!row) continue;
    for (let c = 0; c < modules; c++) if (row[c]) ctx.fillRect(sx + c * cellPx, sy + r * cellPx, cellPx, cellPx);
  }
  ctx.restore();
}

function drawLine(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number): void {
  ctx.strokeStyle = CARD_PALETTE.hairline;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function fitHeaderTitle(ctx: CanvasRenderingContext2D, raw: string, maxWidth: number): string {
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let cut = raw;
  while (cut.length > 1 && ctx.measureText(`${cut}\u2026`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}\u2026`;
}

export async function renderDzikirShareCard(params: RenderDzikirCardParams): Promise<RenderedDzikirCard> {
  await awaitCardFonts();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const grad = ctx.createRadialGradient(CARD_WIDTH / 2, 460, 80, CARD_WIDTH / 2, 675, 860);
  grad.addColorStop(0, CARD_PALETTE.cardSurface);
  grad.addColorStop(1, CARD_PALETTE.bgVignette);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.strokeStyle = CARD_PALETTE.hairline;
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, 48, 48, CARD_WIDTH - 96, CARD_HEIGHT - 96, 28);
  ctx.stroke();

  const meta =
    params.totalPages > 1 ? `${params.pageNumber}/${params.totalPages} \u2022 ${params.target}x` : `${params.target}x`;
  ctx.font = `700 24px ${CARD_FONTS.sans}`;
  const badgeW = Math.ceil(ctx.measureText(meta).width + 36);
  const badgeX = CARD_WIDTH - 96 - badgeW;
  ctx.fillStyle = CARD_PALETTE.cardSurface;
  drawRoundedBox(ctx, badgeX, 94, badgeW, 46, 23);
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.surfaceBorder;
  ctx.stroke();
  ctx.fillStyle = CARD_PALETTE.gold;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(meta, badgeX + badgeW / 2, 117);

  ctx.font = `700 30px ${CARD_FONTS.sans}`;
  ctx.fillStyle = CARD_PALETTE.emerald;
  ctx.textAlign = 'left';
  ctx.fillText(fitHeaderTitle(ctx, params.title, badgeX - 120), 96, 117);
  drawLine(ctx, 96, 174, CARD_WIDTH - 96);

  const layout = computeCardTypography(
    { arabic: params.arabic, translation: params.translation, reference: params.reference },
    (fontSpec, text) => {
      ctx.font = fontSpec;
      return ctx.measureText(text).width;
    }
  );
  let y = 212 + Math.max(0, Math.floor((796 - layout.totalHeight) / 2));
  if (layout.arabic) y = drawBlock(ctx, layout.arabic, y, CARD_PALETTE.textPrimary, true);
  if (layout.translation)
    y = drawBlock(ctx, layout.translation, y + (layout.arabic ? 30 : 0), CARD_PALETTE.textSecondary, false);
  if (layout.reference) {
    if (layout.arabic || layout.translation) {
      drawLine(ctx, CARD_WIDTH / 2 - 44, y + 18, CARD_WIDTH / 2 + 44);
      y += 38;
    }
    drawBlock(ctx, layout.reference, y, CARD_PALETTE.gold, false);
  }
  drawLine(ctx, 96, 1034, CARD_WIDTH - 96);

  drawTasbihMark(ctx, 96, 1070, 64);
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.font = `700 30px ${CARD_FONTS.sans}`;
  ctx.textAlign = 'left';
  ctx.fillText(params.brandTitle, 176, 1102);
  ctx.fillStyle = CARD_PALETTE.textSecondary;
  ctx.font = `400 22px ${CARD_FONTS.sans}`;
  ctx.textBaseline = 'top';
  ctx.fillText(params.qrUrl ? params.scanLabel : params.noQrNote, 96, 1154);
  if (params.qrUrl && params.qrMode === 'page') {
    ctx.fillStyle = CARD_PALETTE.gold;
    ctx.font = `600 19px ${CARD_FONTS.sans}`;
    ctx.fillText(params.pageQrNote, 96, 1194);
  }
  if (params.qrUrl) drawQrPlate(ctx, params.qrUrl, params.qrEcc, CARD_WIDTH - 96, 1162);

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((res) => (res ? resolve(res) : reject(new Error('PNG export failed'))), 'image/png')
  );
  return { blob, width: CARD_WIDTH, height: CARD_HEIGHT, qrMode: params.qrMode };
}
