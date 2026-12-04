import { drawCardFooter } from './dzikir-card-footer.js';
import {
  CARD_FONTS,
  CARD_HEIGHT,
  CARD_PALETTE,
  CARD_WIDTH,
  type ComputedCardBlock,
  computeCardTypography,
  drawRoundedBox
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
  importLabel: string;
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
    document.fonts.load('400 72px "Amiri Quran"'),
    document.fonts.load('400 72px "Amiri"'),
    document.fonts.load('italic 500 32px "Google Sans Flex"'),
    document.fonts.load('700 30px "Google Sans Flex"'),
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

function drawGoldDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();
}

function drawOrnamentDivider(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, r = 5): void {
  const cx = (x1 + x2) / 2;
  const gap = r + 10;
  ctx.save();
  ctx.strokeStyle = CARD_PALETTE.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(cx - gap, y);
  ctx.moveTo(cx + gap, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.fillStyle = CARD_PALETTE.gold;
  drawGoldDiamond(ctx, cx, y, r);
  ctx.restore();
}

function drawCornerOrnaments(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = CARD_PALETTE.hairline;
  ctx.fillStyle = CARD_PALETTE.gold;
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of [
    [72, 72, 1, 1],
    [CARD_WIDTH - 72, 72, -1, 1],
    [72, CARD_HEIGHT - 72, 1, -1],
    [CARD_WIDTH - 72, CARD_HEIGHT - 72, -1, -1]
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 18);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 18, cy);
    ctx.stroke();
    drawGoldDiamond(ctx, cx, cy, 3.5);
  }
  ctx.restore();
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

  // Layered flat Deep Emerald surfaces minimize PNG entropy for compact sharing
  ctx.fillStyle = CARD_PALETTE.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.strokeStyle = CARD_PALETTE.hairline;
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, 42, 42, CARD_WIDTH - 84, CARD_HEIGHT - 84, 28);
  ctx.stroke();

  ctx.fillStyle = CARD_PALETTE.panel;
  drawRoundedBox(ctx, 54, 54, CARD_WIDTH - 108, CARD_HEIGHT - 108, 22);
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.innerHairline;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const meta =
    params.totalPages > 1 ? `${params.pageNumber}/${params.totalPages} \u2022 ${params.target}x` : `${params.target}x`;
  ctx.font = `700 24px ${CARD_FONTS.sans}`;
  const badgeW = Math.ceil(ctx.measureText(meta).width + 36);
  const badgeX = CARD_WIDTH - 96 - badgeW;
  ctx.fillStyle = CARD_PALETTE.badgeBg;
  drawRoundedBox(ctx, badgeX, 91, badgeW, 46, 23);
  ctx.fill();
  ctx.strokeStyle = CARD_PALETTE.surfaceBorder;
  ctx.stroke();
  ctx.fillStyle = CARD_PALETTE.gold;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(meta, badgeX + badgeW / 2, 114);

  ctx.font = `700 29px ${CARD_FONTS.sans}`;
  ctx.fillStyle = CARD_PALETTE.emerald;
  ctx.textAlign = 'left';
  ctx.fillText(fitHeaderTitle(ctx, params.title, badgeX - 120), 96, 114);
  drawOrnamentDivider(ctx, 96, 166, CARD_WIDTH - 96, 5);

  const dividerY = drawCardFooter(ctx, params);
  drawCornerOrnaments(ctx);
  const bodyTop = 194;
  const bodyHeight = dividerY - 26 - bodyTop;
  const layout = computeCardTypography(
    { arabic: params.arabic, translation: params.translation, reference: params.reference },
    (fontSpec, text) => {
      ctx.font = fontSpec;
      return ctx.measureText(text).width;
    },
    bodyHeight
  );
  let y = bodyTop + Math.floor((bodyHeight - layout.totalHeight) / 2);
  if (layout.arabic) y = drawBlock(ctx, layout.arabic, y, CARD_PALETTE.arabic, true);
  if (layout.translation)
    y = drawBlock(ctx, layout.translation, y + (layout.arabic ? 30 : 0), CARD_PALETTE.translation, false);
  if (layout.reference) {
    if (layout.arabic || layout.translation) {
      drawOrnamentDivider(ctx, CARD_WIDTH / 2 - 58, y + 18, CARD_WIDTH / 2 + 58, 4);
      y += 38;
    }
    drawBlock(ctx, layout.reference, y, CARD_PALETTE.reference, false);
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((res) => (res ? resolve(res) : reject(new Error('PNG export failed'))), 'image/png')
  );
  return { blob, width: CARD_WIDTH, height: CARD_HEIGHT, qrMode: params.qrMode };
}
