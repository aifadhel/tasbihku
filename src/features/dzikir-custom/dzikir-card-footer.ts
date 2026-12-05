import { encodeQR } from 'qr';
import { wrapTextLines } from './dzikir-card-layout.js';
import { drawRoundedBox } from './dzikir-card-ornaments.js';
import { CARD_FONTS, CARD_FORMATS, CARD_PALETTES, type CardGeometry, type CardPalette } from './dzikir-card-presets.js';
import type { RenderDzikirCardParams } from './dzikir-share-card.js';

// Bead center coordinates [x0, y0, x1, y1, ...] (r=17.2) extracted from public/icon.svg (512x512 viewBox)
const TASBIH_BEAD_RADIUS = 17.2;
const TASBIH_BEAD_XY: readonly number[] = [
  314.69, 385.88, 256.99, 401.35, 197.48, 396.14, 143.34, 370.89, 101.11, 328.66, 75.86, 274.52, 70.65, 215.01, 86.12,
  157.31, 120.38, 108.38, 169.31, 74.12, 227.01, 58.65, 286.52, 63.86, 340.66, 89.11, 382.89, 131.34, 408.14, 185.48,
  413.35, 244.99, 397.88, 302.69
];
const TASBIH_IMAM_BEAD: readonly [number, number, number] = [363.62, 351.62, 18.06];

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
  geom: CardGeometry = CARD_FORMATS.feed,
  palette: CardPalette = CARD_PALETTES.emerald
): number {
  const left = geom.cardX + geom.padX;
  const right = geom.cardX + geom.cardW - geom.padX;
  const footerBottom = geom.footerBottom;
  let labelRight = right;
  let qrLayout: { matrix: boolean[][]; cell: number; x: number; y: number; side: number; pad: number } | null = null;

  if (params.qrUrl) {
    const matrix = encodeQR(params.qrUrl, 'raw', { ecc: params.qrEcc, border: 4 });
    // Integer module sizes keep exported pixels sharp; the matrix includes its 4-module quiet zone.
    const cell = Math.min(7, Math.floor(geom.qrMaxSide / matrix.length));
    const side = matrix.length * cell;
    const pad = 10;
    const plateSide = side + pad * 2;
    const x = right - plateSide;
    const y = footerBottom - plateSide;
    qrLayout = { matrix, cell, x, y, side: plateSide, pad };
    labelRight = x - 34;
  }

  const bandTop = qrLayout ? qrLayout.y - 24 : footerBottom - 176;
  ctx.save();
  ctx.save();
  drawRoundedBox(ctx, geom.cardX, geom.cardY, geom.cardW, geom.cardH, geom.cardRadius);
  ctx.clip();
  ctx.fillStyle = palette.footerBg;
  ctx.fillRect(geom.cardX, bandTop, geom.cardW, geom.cardY + geom.cardH - bandTop);
  ctx.restore();

  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(geom.cardX, bandTop);
  ctx.lineTo(geom.cardX + geom.cardW, bandTop);
  ctx.stroke();

  if (qrLayout) {
    const { matrix, cell, x, y, side, pad: qrPad } = qrLayout;
    ctx.fillStyle = palette.qrLight;
    drawRoundedBox(ctx, x, y, side, side, 18);
    ctx.fill();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = palette.qrDark;
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) ctx.fillRect(x + qrPad + c * cell, y + qrPad + r * cell, cell, cell);
      });
    });
  }

  const font = `600 28px ${CARD_FONTS.sans}`;
  ctx.font = font;
  const lines = wrapTextLines(params.importLabel, labelRight - left, (_, text) => ctx.measureText(text).width, font);
  const stackH = 68 + lines.length * 38;
  const top = Math.round((bandTop + footerBottom - stackH) / 2) + 4;
  drawTasbihMark(ctx, left, top, 54, palette);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `700 29px ${CARD_FONTS.sans}`;
  ctx.fillText(params.brandTitle, left + 68, top + 27);
  ctx.font = font;
  ctx.fillStyle = palette.textSecondary;
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => {
    ctx.fillText(line, left, top + 68 + i * 38);
  });
  ctx.restore();
  return bandTop;
}
