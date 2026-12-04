export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export const CARD_PALETTE = {
  bg: '#0e1b15',
  panel: '#12211a',
  footerBg: '#0c1812',
  badgeBg: '#182b22',
  arabic: '#dcc48c',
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
} as const;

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
const BODY_CONTENT_WIDTH = 840;
const BODY_MAX_HEIGHT = 768;
const SIZE_PRESETS: readonly [number, number, number][] = [
  [72, 32, 24],
  [60, 29, 23],
  [50, 26, 22],
  [42, 24, 20],
  [35, 22, 19],
  [30, 20, 18]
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

export function wrapBalancedLines(text: string, maxWidth: number, measure: TextMeasureFn, fontSpec: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const out: string[] = [];
  for (const para of clean.split(/\r?\n/)) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    const base = wrapTextLines(trimmed, maxWidth, measure, fontSpec);
    if (base.length <= 1) {
      out.push(...base);
      continue;
    }
    let widestWord = 0;
    for (const w of trimmed.split(/\s+/)) widestWord = Math.max(widestWord, measure(fontSpec, w));
    let lo = Math.max(Math.floor(maxWidth * 0.52), Math.ceil(widestWord));
    let hi = maxWidth;
    let best = base;
    for (let i = 0; i < 7 && lo <= hi; i++) {
      const mid = Math.floor((lo + hi) / 2);
      const trial = wrapTextLines(trimmed, mid, measure, fontSpec);
      if (trial.length <= base.length) {
        best = trial;
        hi = mid - 1;
      } else lo = mid + 1;
    }
    out.push(...best);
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
  fontPrefix: string,
  family: string,
  mult: number,
  m: TextMeasureFn
): ComputedCardBlock | null {
  const clean = text.trim();
  if (!clean) return null;
  const fontSpec = `${fontPrefix} ${size}px ${family}`;
  const lines = wrapBalancedLines(clean, BODY_CONTENT_WIDTH, m, fontSpec);
  return lines.length > 0 ? { lines, fontSize: size, lineHeight: Math.round(size * mult), fontSpec } : null;
}

function stackHeight(ar: ComputedCardBlock | null, tr: ComputedCardBlock | null, rf: ComputedCardBlock | null): number {
  let h = ar ? ar.lines.length * ar.lineHeight : 0;
  if (tr) h += (h > 0 ? 30 : 0) + tr.lines.length * tr.lineHeight;
  if (rf) h += (h > 0 ? 38 : 0) + rf.lines.length * rf.lineHeight;
  return h;
}

export function computeCardTypography(
  input: CardLayoutInput,
  measure: TextMeasureFn,
  maxHeight = BODY_MAX_HEIGHT
): ComputedCardTypography {
  let ar: ComputedCardBlock | null = null;
  let tr: ComputedCardBlock | null = null;
  let rf: ComputedCardBlock | null = null;
  for (const [arSize, trSize, rfSize] of SIZE_PRESETS) {
    ar = buildBlock(input.arabic, arSize, '400', CARD_FONTS.arabic, 1.92, measure);
    tr = buildBlock(input.translation, trSize, 'italic 500', CARD_FONTS.sans, 1.52, measure);
    rf = buildBlock(input.reference, rfSize, '500', CARD_FONTS.sans, 1.42, measure);
    const totalHeight = stackHeight(ar, tr, rf);
    if (totalHeight <= maxHeight) return { arabic: ar, translation: tr, reference: rf, totalHeight, truncated: false };
  }

  let truncated = false;
  const trim = (b: ComputedCardBlock | null, maxLines: number): ComputedCardBlock | null => {
    if (!b) return null;
    const res = clampLines(b, maxLines);
    truncated ||= res.clipped;
    return res.block;
  };
  rf = trim(rf, 2);
  const avail = maxHeight - (rf ? rf.lines.length * rf.lineHeight + 38 : 0) - (ar && tr ? 30 : 0);
  if (ar) ar = trim(ar, Math.max(2, Math.floor((avail * (tr ? 0.58 : 1)) / ar.lineHeight)));
  if (tr) {
    const rem = Math.max(tr.lineHeight, avail - (ar ? ar.lines.length * ar.lineHeight : 0));
    tr = trim(tr, Math.max(1, Math.floor(rem / tr.lineHeight)));
  }
  return { arabic: ar, translation: tr, reference: rf, totalHeight: stackHeight(ar, tr, rf), truncated };
}
