import { CARD_FONTS, CARD_PALETTE } from './dzikir-card-presets.js';

export { CARD_PALETTE };

export interface CardLayoutInput {
  arabic: string;
  latin?: string;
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
  latin: ComputedCardBlock | null;
  translation: ComputedCardBlock | null;
  reference: ComputedCardBlock | null;
  totalHeight: number;
  truncated: boolean;
}

export interface CardLayoutOptions {
  maxHeight?: number;
  contentWidth?: number;
  heroPreset?: readonly [number, number, number];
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
  text: string | undefined,
  size: number,
  fontPrefix: string,
  family: string,
  mult: number,
  maxWidth: number,
  m: TextMeasureFn
): ComputedCardBlock | null {
  const clean = (text ?? '').trim();
  if (!clean) return null;
  const fontSpec = `${fontPrefix} ${size}px ${family}`;
  const lines = wrapBalancedLines(clean, maxWidth, m, fontSpec);
  return lines.length > 0 ? { lines, fontSize: size, lineHeight: Math.round(size * mult), fontSpec } : null;
}

function stackHeight(
  ar: ComputedCardBlock | null,
  la: ComputedCardBlock | null,
  tr: ComputedCardBlock | null,
  rf: ComputedCardBlock | null
): number {
  let h = ar ? ar.lines.length * ar.lineHeight : 0;
  if (la) h += (h > 0 ? 22 : 0) + la.lines.length * la.lineHeight;
  if (tr) h += (h > 0 ? (la ? 24 : 30) : 0) + tr.lines.length * tr.lineHeight;
  if (rf) h += (h > 0 ? 38 : 0) + rf.lines.length * rf.lineHeight;
  return h;
}

export function computeCardTypography(
  input: CardLayoutInput,
  measure: TextMeasureFn,
  maxHeightOrOpts: number | CardLayoutOptions = BODY_MAX_HEIGHT
): ComputedCardTypography {
  const opts = typeof maxHeightOrOpts === 'number' ? { maxHeight: maxHeightOrOpts } : maxHeightOrOpts;
  const maxHeight = opts.maxHeight ?? BODY_MAX_HEIGHT;
  const contentWidth = opts.contentWidth ?? BODY_CONTENT_WIDTH;
  const presets = opts.heroPreset ? [opts.heroPreset, ...SIZE_PRESETS] : SIZE_PRESETS;
  let ar: ComputedCardBlock | null = null;
  let la: ComputedCardBlock | null = null;
  let tr: ComputedCardBlock | null = null;
  let rf: ComputedCardBlock | null = null;
  for (const [arSize, trSize, rfSize] of presets) {
    const mk = (text: string | undefined, size: number, style: string, fam: string, mult: number) =>
      buildBlock(text, size, style, fam, mult, contentWidth, measure);
    ar = mk(input.arabic, arSize, '400', CARD_FONTS.arabic, 1.9);
    la = mk(input.latin, Math.max(18, Math.round(trSize * 0.9)), 'italic 500', CARD_FONTS.sans, 1.46);
    tr = mk(input.translation, trSize, 'italic 500', CARD_FONTS.sans, 1.52);
    rf = mk(input.reference, rfSize, '500', CARD_FONTS.sans, 1.42);
    const totalHeight = stackHeight(ar, la, tr, rf);
    if (totalHeight <= maxHeight) {
      return { arabic: ar, latin: la, translation: tr, reference: rf, totalHeight, truncated: false };
    }
  }

  let truncated = false;
  const trim = (b: ComputedCardBlock | null, maxLines: number): ComputedCardBlock | null => {
    if (!b) return null;
    const res = clampLines(b, maxLines);
    truncated ||= res.clipped;
    return res.block;
  };
  rf = trim(rf, 2);
  const gapLa = ar && la ? 22 : 0;
  const gapTr = tr && (ar || la) ? (la ? 24 : 30) : 0;
  const avail = maxHeight - (rf ? rf.lines.length * rf.lineHeight + 38 : 0) - gapLa - gapTr;
  const arShare = la && tr ? 0.5 : tr || la ? 0.58 : 1;
  if (ar) ar = trim(ar, Math.max(2, Math.floor((avail * arShare) / ar.lineHeight)));
  if (la) {
    const laAvail = Math.max(la.lineHeight, avail - (ar ? ar.lines.length * ar.lineHeight : 0));
    la = trim(la, Math.max(1, Math.floor((laAvail * (tr ? 0.45 : 1)) / la.lineHeight)));
  }
  if (tr) {
    const used = (ar ? ar.lines.length * ar.lineHeight : 0) + (la ? la.lines.length * la.lineHeight : 0);
    const rem = Math.max(tr.lineHeight, avail - used);
    tr = trim(tr, Math.max(1, Math.floor(rem / tr.lineHeight)));
  }
  return { arabic: ar, latin: la, translation: tr, reference: rf, totalHeight: stackHeight(ar, la, tr, rf), truncated };
}
