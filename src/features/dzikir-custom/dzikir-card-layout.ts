export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export const CARD_PALETTE = {
  bg: '#0e1b15',
  bgVignette: '#09110d',
  cardSurface: '#14201a',
  textPrimary: '#e1e3df',
  textSecondary: '#c5cfc8',
  gold: '#dcc48c',
  emerald: '#8cd6b5',
  qrDark: '#0e1b15',
  qrLight: '#ffffff',
  hairline: 'rgba(220, 196, 140, 0.28)',
  surfaceBorder: 'rgba(140, 214, 181, 0.22)'
} as const;

export const CARD_FONTS = {
  arabic: '"Amiri Quran", "Amiri", "Traditional Arabic", serif',
  sans: '"Google Sans Flex Variable", "Google Sans Flex", system-ui, sans-serif'
} as const;

// Bead center coordinates [x0, y0, x1, y1, ...] (r=17.2) extracted from public/icon.svg (512x512 viewBox)
const TASBIH_BEAD_RADIUS = 17.2;
const TASBIH_BEAD_XY: readonly number[] = [
  314.69, 385.88, 256.99, 401.35, 197.48, 396.14, 143.34, 370.89, 101.11, 328.66, 75.86, 274.52, 70.65, 215.01, 86.12,
  157.31, 120.38, 108.38, 169.31, 74.12, 227.01, 58.65, 286.52, 63.86, 340.66, 89.11, 382.89, 131.34, 408.14, 185.48,
  413.35, 244.99, 397.88, 302.69
];
const TASBIH_IMAM_BEAD: readonly [number, number, number] = [363.62, 351.62, 18.06];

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

export function drawTasbihMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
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

export interface CardLayoutInput {
  arabic: string;
  translation: string;
  reference: string;
}

export interface ComputedCardBlock {
  lines: string[];
  fontSize: number;
  lineHeight: number;
  fontSpec: string;
}

export interface ComputedCardTypography {
  arabic: ComputedCardBlock | null;
  translation: ComputedCardBlock | null;
  reference: ComputedCardBlock | null;
  totalHeight: number;
  truncated: boolean;
}

export type TextMeasureFn = (fontSpec: string, text: string) => number;
const BODY_CONTENT_WIDTH = 860;
const BODY_MAX_HEIGHT = 768;
const SIZE_PRESETS: readonly [number, number, number][] = [
  [64, 30, 24],
  [54, 28, 23],
  [46, 25, 22],
  [38, 23, 21],
  [32, 21, 19]
];

export function wrapTextLines(text: string, maxWidth: number, measure: TextMeasureFn, fontSpec: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const out: string[] = [];
  for (const para of clean.split(/\r?\n/)) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(fontSpec, candidate) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      if (measure(fontSpec, word) <= maxWidth) {
        line = word;
        continue;
      }
      let chunk = '';
      for (const ch of word) {
        if (measure(fontSpec, chunk + ch) > maxWidth && chunk) {
          out.push(chunk);
          chunk = ch;
        } else chunk += ch;
      }
      line = chunk;
    }
    if (line) out.push(line);
  }
  return out;
}

function clampLines(block: ComputedCardBlock, maxLines: number): { block: ComputedCardBlock; clipped: boolean } {
  if (block.lines.length <= maxLines) return { block, clipped: false };
  const lines = block.lines.slice(0, Math.max(1, maxLines));
  const last = lines.length - 1;
  lines[last] = `${(lines[last] ?? '').replace(/[.,;:\s]+$/, '')}\u2026`;
  return { block: { ...block, lines }, clipped: true };
}

function buildBlock(
  text: string,
  size: number,
  weight: number,
  family: string,
  mult: number,
  m: TextMeasureFn
): ComputedCardBlock | null {
  const clean = text.trim();
  if (!clean) return null;
  const fontSpec = `${weight} ${size}px ${family}`;
  const lines = wrapTextLines(clean, BODY_CONTENT_WIDTH, m, fontSpec);
  return lines.length > 0 ? { lines, fontSize: size, lineHeight: Math.round(size * mult), fontSpec } : null;
}

function stackHeight(ar: ComputedCardBlock | null, tr: ComputedCardBlock | null, rf: ComputedCardBlock | null): number {
  let h = ar ? ar.lines.length * ar.lineHeight : 0;
  if (tr) h += (h > 0 ? 30 : 0) + tr.lines.length * tr.lineHeight;
  if (rf) h += (h > 0 ? 38 : 0) + rf.lines.length * rf.lineHeight;
  return h;
}

export function computeCardTypography(input: CardLayoutInput, measure: TextMeasureFn): ComputedCardTypography {
  let ar: ComputedCardBlock | null = null;
  let tr: ComputedCardBlock | null = null;
  let rf: ComputedCardBlock | null = null;
  for (const [arSize, trSize, rfSize] of SIZE_PRESETS) {
    ar = buildBlock(input.arabic, arSize, 700, CARD_FONTS.arabic, 1.88, measure);
    tr = buildBlock(input.translation, trSize, 400, CARD_FONTS.sans, 1.48, measure);
    rf = buildBlock(input.reference, rfSize, 600, CARD_FONTS.sans, 1.38, measure);
    const totalHeight = stackHeight(ar, tr, rf);
    if (totalHeight <= BODY_MAX_HEIGHT)
      return { arabic: ar, translation: tr, reference: rf, totalHeight, truncated: false };
  }

  let truncated = false;
  const trim = (b: ComputedCardBlock | null, maxLines: number): ComputedCardBlock | null => {
    if (!b) return null;
    const res = clampLines(b, maxLines);
    truncated ||= res.clipped;
    return res.block;
  };
  rf = trim(rf, 2);
  const avail = BODY_MAX_HEIGHT - (rf ? rf.lines.length * rf.lineHeight + 38 : 0) - (ar && tr ? 30 : 0);
  if (ar) ar = trim(ar, Math.max(2, Math.floor((avail * (tr ? 0.58 : 1)) / ar.lineHeight)));
  if (tr) {
    const rem = Math.max(tr.lineHeight, avail - (ar ? ar.lines.length * ar.lineHeight : 0));
    tr = trim(tr, Math.max(1, Math.floor(rem / tr.lineHeight)));
  }
  return { arabic: ar, translation: tr, reference: rf, totalHeight: stackHeight(ar, tr, rf), truncated };
}
