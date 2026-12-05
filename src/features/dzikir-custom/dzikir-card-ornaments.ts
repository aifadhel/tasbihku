import type { CardPalette } from './dzikir-card-presets.js';

export function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export function drawGoldDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();
}

export function drawRubElHizb(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  const half = r * 0.72;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-half, -half, half * 2, half * 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-half, -half, half * 2, half * 2);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = color;
  drawGoldDiamond(ctx, 0, 0, Math.max(2.6, r * 0.28));
  ctx.restore();
}

export function drawOrnamentDivider(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  palette: CardPalette,
  r = 5,
  style: 'diamond' | 'rosette' = 'diamond'
): void {
  const cx = (x1 + x2) / 2;
  const gap = style === 'rosette' ? r + 14 : r + 10;
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(cx - gap, y);
  ctx.moveTo(cx + gap, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.fillStyle = palette.gold;
  if (style === 'rosette') drawRubElHizb(ctx, cx, y, r, palette.gold);
  else drawGoldDiamond(ctx, cx, y, r);
  ctx.restore();
}

export function drawRectCorners(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  arm: number,
  palette: CardPalette,
  diamondRadius = 3.5
): void {
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.fillStyle = palette.gold;
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1]
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * arm, cy);
    ctx.stroke();
    if (diamondRadius > 0) drawGoldDiamond(ctx, cx, cy, diamondRadius);
  }
  ctx.restore();
}
