export type CardFormat = 'feed' | 'story';
export type CardTheme = 'emerald' | 'parchment';

export interface CardPalette {
  bg: string;
  panel: string;
  footerBg: string;
  badgeBg: string;
  arabic: string;
  latin: string;
  translation: string;
  reference: string;
  textPrimary: string;
  textSecondary: string;
  gold: string;
  emerald: string;
  qrDark: string;
  qrLight: string;
  hairline: string;
  innerHairline: string;
  surfaceBorder: string;
}

export interface CardGeometry {
  width: number;
  height: number;
  outerPad: number;
  innerPad: number;
  cornerInset: number;
  headerY: number;
  dividerY: number;
  bodyTop: number;
  footerBottom: number;
  qrMaxSide: number;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export const CARD_PALETTES: Record<CardTheme, CardPalette> = {
  emerald: {
    bg: '#0e1b15',
    panel: '#12211a',
    footerBg: '#0c1812',
    badgeBg: '#182b22',
    arabic: '#dcc48c',
    latin: '#b7d4c5',
    translation: '#c5cfc8',
    reference: '#9ca8a1',
    textPrimary: '#e1e3df',
    textSecondary: '#c5cfc8',
    gold: '#dcc48c',
    emerald: '#8cd6b5',
    qrDark: '#0e1b15',
    qrLight: '#f4efe2',
    hairline: 'rgba(220, 196, 140, 0.30)',
    innerHairline: 'rgba(140, 214, 181, 0.16)',
    surfaceBorder: 'rgba(140, 214, 181, 0.24)'
  },
  parchment: {
    bg: '#efe8d8',
    panel: '#f6f1e4',
    footerBg: '#e8e0cc',
    badgeBg: '#e2d9c2',
    arabic: '#132a20',
    latin: '#3f5048',
    translation: '#2a4136',
    reference: '#4a5c53',
    textPrimary: '#132a20',
    textSecondary: '#2a4136',
    gold: '#68480e',
    emerald: '#16523b',
    qrDark: '#0e1b15',
    qrLight: '#ffffff',
    hairline: 'rgba(104, 72, 14, 0.28)',
    innerHairline: 'rgba(22, 82, 59, 0.16)',
    surfaceBorder: 'rgba(22, 82, 59, 0.28)'
  }
};

export const CARD_PALETTE = CARD_PALETTES.emerald;

export const CARD_FORMATS: Record<CardFormat, CardGeometry> = {
  feed: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    outerPad: 42,
    innerPad: 54,
    cornerInset: 72,
    headerY: 114,
    dividerY: 166,
    bodyTop: 194,
    footerBottom: CARD_HEIGHT - 86,
    qrMaxSide: 424
  },
  story: {
    width: CARD_WIDTH,
    height: 1920,
    outerPad: 42,
    innerPad: 54,
    cornerInset: 72,
    headerY: 204,
    dividerY: 256,
    bodyTop: 290,
    footerBottom: 1920 - 164,
    qrMaxSide: 424
  }
};

export const CARD_FONTS = {
  arabic: '"Amiri Quran", "Amiri", "Traditional Arabic", serif',
  sans: '"Google Sans Flex Variable", "Google Sans Flex", system-ui, sans-serif'
} as const;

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

export function drawOrnamentDivider(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  palette: CardPalette,
  r = 5
): void {
  const cx = (x1 + x2) / 2;
  const gap = r + 10;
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
  drawGoldDiamond(ctx, cx, y, r);
  ctx.restore();
}

export function drawCornerOrnaments(ctx: CanvasRenderingContext2D, geom: CardGeometry, palette: CardPalette): void {
  const ci = geom.cornerInset;
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.fillStyle = palette.gold;
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of [
    [ci, ci, 1, 1],
    [geom.width - ci, ci, -1, 1],
    [ci, geom.height - ci, 1, -1],
    [geom.width - ci, geom.height - ci, -1, -1]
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
