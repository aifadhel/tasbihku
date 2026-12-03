import { encodeQR } from 'qr';
import {
  CARD_FONTS,
  CARD_HEIGHT,
  CARD_PALETTE,
  CARD_WIDTH,
  drawRoundedBox,
  wrapTextLines
} from './dzikir-card-layout.js';
import type { RenderDzikirCardParams } from './dzikir-share-card.js';

// Bead center coordinates [x0, y0, x1, y1, ...] (r=17.2) extracted from public/icon.svg (512x512 viewBox)
const TASBIH_BEAD_RADIUS = 17.2;
const TASBIH_BEAD_XY: readonly number[] = [
  314.69, 385.88, 256.99, 401.35, 197.48, 396.14, 143.34, 370.89, 101.11, 328.66, 75.86, 274.52, 70.65, 215.01, 86.12,
  157.31, 120.38, 108.38, 169.31, 74.12, 227.01, 58.65, 286.52, 63.86, 340.66, 89.11, 382.89, 131.34, 408.14, 185.48,
  413.35, 244.99, 397.88, 302.69
];
const TASBIH_IMAM_BEAD: readonly [number, number, number] = [363.62, 351.62, 18.06];

function drawTasbihMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 512, size / 512);
  ctx.fillStyle = CARD_PALETTE.emerald;
  for (let i = 0; i < TASBIH_BEAD_XY.length; i += 2) {
    ctx.beginPath();
    ctx.arc(TASBIH_BEAD_XY[i] ?? 0, TASBIH_BEAD_XY[i + 1] ?? 0, TASBIH_BEAD_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = CARD_PALETTE.gold;
  ctx.beginPath();
  ctx.arc(TASBIH_IMAM_BEAD[0], TASBIH_IMAM_BEAD[1], TASBIH_IMAM_BEAD[2], 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(398.27, 386.27);
  ctx.rotate((-45 * Math.PI) / 180);
  drawRoundedBox(ctx, -14.5, -23, 29, 46, 14.5);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = CARD_PALETTE.gold;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(413.12, 401.12);
  ctx.bezierCurveTo(433.12, 421.12, 431.12, 445.12, 403.12, 463.12);
  ctx.stroke();
  ctx.restore();
}

export function drawCardFooter(ctx: CanvasRenderingContext2D, params: RenderDzikirCardParams): number {
  const left = 96;
  const right = CARD_WIDTH - left;
  const bottom = CARD_HEIGHT - 80;
  let labelRight = right;
  let dividerY = 1034;
  ctx.save();
  if (params.qrUrl) {
    const matrix = encodeQR(params.qrUrl, 'raw', { ecc: params.qrEcc, border: 4 });
    // Integer module sizes keep the exported pixels sharp. The matrix includes the quiet zone.
    const cell = Math.min(7, Math.floor(432 / matrix.length));
    const side = matrix.length * cell;
    const x = right - side;
    const y = bottom - side;
    ctx.fillStyle = CARD_PALETTE.qrLight;
    ctx.fillRect(x, y, side, side);
    ctx.fillStyle = CARD_PALETTE.qrDark;
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
      });
    });
    labelRight = x - 40;
    dividerY = y - 24;
  }

  const font = `600 32px ${CARD_FONTS.sans}`;
  ctx.font = font;
  const lines = wrapTextLines(params.importLabel, labelRight - left, (_, text) => ctx.measureText(text).width, font);
  const top = Math.round((dividerY + bottom - 72 - lines.length * 42) / 2);
  drawTasbihMark(ctx, left, top, 56);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CARD_PALETTE.textPrimary;
  ctx.font = `700 30px ${CARD_FONTS.sans}`;
  ctx.fillText(params.brandTitle, left + 70, top + 28);
  ctx.font = font;
  ctx.fillStyle = CARD_PALETTE.textSecondary;
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => {
    ctx.fillText(line, left, top + 72 + i * 42);
  });
  ctx.restore();
  return dividerY;
}
