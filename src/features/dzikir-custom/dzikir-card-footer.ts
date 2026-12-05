import { encodeQR } from 'qr';
import { wrapTextLines } from './dzikir-card-layout.js';
import { drawRoundedBox } from './dzikir-card-ornaments.js';
import { CARD_FONTS, type CardGeometry, type CardPalette } from './dzikir-card-presets.js';
import type { RenderDzikirCardParams } from './dzikir-share-card.js';

// Bead center coordinates [x0, y0, x1, y1, ...] (r=17.2) extracted from public/icon.svg (512x512 viewBox)
const TASBIH_BEAD_RADIUS = 17.2;
const TASBIH_BEAD_XY: readonly number[] = [
  314.69, 385.88, 256.99, 401.35, 197.48, 396.14, 143.34, 370.89, 101.11, 328.66, 75.86, 274.52, 70.65, 215.01, 86.12,
  157.31, 120.38, 108.38, 169.31, 74.12, 227.01, 58.65, 286.52, 63.86, 340.66, 89.11, 382.89, 131.34, 408.14, 185.48,
  413.35, 244.99, 397.88, 302.69
];
const TASBIH_IMAM_BEAD: readonly [number, number, number] = [363.62, 351.62, 18.06];
const QR_MODULE_SIZE = 6;
const QR_MAX_SIDE = 440;
const QR_PLATE_PAD = 10;

function drawTasbihMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, palette: CardPalette): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 512, size / 512);
  ctx.fillStyle = palette.emerald;
  for (let i = 0; i < TASBIH_BEAD_XY.length; i += 2) {
    ctx.beginPath();
    ctx.arc(TASBIH_BEAD_XY[i] ?? 0, TASBIH_BEAD_XY[i + 1] ?? 0, TASBIH_BEAD_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = palette.gold;
  ctx.beginPath();
  ctx.arc(TASBIH_IMAM_BEAD[0], TASBIH_IMAM_BEAD[1], TASBIH_IMAM_BEAD[2], 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(398.27, 386.27);
  ctx.rotate((-45 * Math.PI) / 180);
  drawRoundedBox(ctx, -14.5, -23, 29, 46, 14.5);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(413.12, 401.12);
  ctx.bezierCurveTo(433.12, 421.12, 431.12, 445.12, 403.12, 463.12);
  ctx.stroke();
  ctx.restore();
}

export function drawCardFooter(
  ctx: CanvasRenderingContext2D,
  params: RenderDzikirCardParams,
  geom: CardGeometry,
  palette: CardPalette
): number {
  const left = geom.cardX + geom.padX;
  const right = geom.cardX + geom.cardW - geom.padX;
  const footerBottom = geom.footerBottom;
  let labelRight = right;
  let qrLayout: { matrix: boolean[][]; cell: number; x: number; y: number; side: number } | null = null;

  if (params.qrUrl) {
    const matrix = encodeQR(params.qrUrl, 'raw', { ecc: params.qrEcc, border: 4 });
    const cell = Math.min(QR_MODULE_SIZE, Math.floor(QR_MAX_SIDE / matrix.length));
    const symbolSide = matrix.length * cell;
    const plateSide = symbolSide + QR_PLATE_PAD * 2;
    // Align the QR origin for 360px and 540px resampling.
    const x = Math.floor((right - QR_PLATE_PAD - symbolSide) / QR_MODULE_SIZE) * QR_MODULE_SIZE - QR_PLATE_PAD;
    const y = Math.floor((footerBottom - QR_PLATE_PAD - symbolSide) / QR_MODULE_SIZE) * QR_MODULE_SIZE - QR_PLATE_PAD;
    qrLayout = { matrix, cell, x, y, side: plateSide };
    labelRight = x - 24;
  }

  const bandTop = Math.min(qrLayout?.y ?? footerBottom, footerBottom - 96) - 16;
  const bandBottom = footerBottom + 14;
  const inset = 28;
  ctx.save();
  ctx.fillStyle = palette.footerBg;
  drawRoundedBox(ctx, geom.cardX + inset, bandTop, geom.cardW - inset * 2, bandBottom - bandTop, 18);
  ctx.fill();

  ctx.strokeStyle = palette.innerHairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, bandTop);
  ctx.lineTo(right, bandTop);
  ctx.stroke();

  if (qrLayout) {
    const { matrix, cell, x, y, side } = qrLayout;
    ctx.fillStyle = palette.qrLight;
    drawRoundedBox(ctx, x, y, side, side, 14);
    ctx.fill();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = palette.qrDark;
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) ctx.fillRect(x + QR_PLATE_PAD + c * cell, y + QR_PLATE_PAD + r * cell, cell, cell);
      });
    });
  }

  const font = `500 28px ${CARD_FONTS.sans}`;
  const labelLeft = left + 68;
  ctx.font = font;
  const lines = wrapTextLines(
    params.importLabel,
    labelRight - labelLeft,
    (_, text) => ctx.measureText(text).width,
    font
  );
  const stackH = 44 + lines.length * 38;
  const top = Math.round((bandTop + bandBottom - stackH) / 2);
  drawTasbihMark(ctx, left, top - 3, 56, palette);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 32px ${CARD_FONTS.sans}`;
  ctx.fillText(params.brandTitle, labelLeft, top);
  ctx.font = font;
  ctx.fillStyle = palette.textSecondary;
  lines.forEach((line, i) => {
    ctx.fillText(line, labelLeft, top + 44 + i * 38);
  });
  ctx.restore();
  return bandTop;
}
