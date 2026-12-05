import { CARD_FONTS, CARD_PALETTE, type CardBodySpacing } from './dzikir-card-presets.js';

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
  top: number;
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
  spacing?: CardBodySpacing;
  uprightTranslation?: boolean;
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
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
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
  return text.split(/\r?\n/).flatMap((para) => {
    const base = wrapTextLines(para, maxWidth, measure, fontSpec);
    if (base.length <= 1) return base;
    const words = para.trim().split(/\s+/);
    const widestWord = Math.max(...words.map((word) => measure(fontSpec, word)));
    let lo = Math.max(Math.floor(maxWidth * 0.52), Math.ceil(widestWord));
    let hi = maxWidth;
    let best = base;
    for (let i = 0; i < 7 && lo <= hi; i++) {
      const mid = Math.floor((lo + hi) / 2);
      const trial = wrapTextLines(para, mid, measure, fontSpec);
      if (trial.length <= base.length) {
        best = trial;
        hi = mid - 1;
      } else lo = mid + 1;
    }
    return best;
  });
}

export function ellipsizeCardLine(text: string, maxWidth: number, measure: (text: string) => number): string {
  const chars = Array.from(text.trimEnd());
  while (chars.length && measure(`${chars.join('').trimEnd()}\u2026`) > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}\u2026`;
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
  return lines.length > 0 ? { lines, fontSize: size, lineHeight: Math.round(size * mult), fontSpec, top: 0 } : null;
}

function positionBlocks(blocks: readonly (ComputedCardBlock | null)[], gaps: readonly number[]): number {
  let height = 0;
  for (const [i, block] of blocks.entries()) {
    if (!block) continue;
    block.top = height > 0 ? height + (gaps[i] ?? 0) : 0;
    height = block.top + block.lines.length * block.lineHeight;
  }
  return height;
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
  const gaps = [
    0,
    opts.spacing?.blockGap ?? 22,
    opts.spacing?.blockGap ?? (input.latin?.trim() ? 24 : 30),
    opts.spacing?.referenceGap ?? 38
  ] as const;
  let ar: ComputedCardBlock | null = null;
  let la: ComputedCardBlock | null = null;
  let tr: ComputedCardBlock | null = null;
  let rf: ComputedCardBlock | null = null;
  for (const [arSize, trSize, rfSize] of presets) {
    const mk = (text: string | undefined, size: number, style: string, fam: string, mult: number) =>
      buildBlock(text, size, style, fam, mult, contentWidth, measure);
    ar = mk(input.arabic, arSize, '400', CARD_FONTS.arabic, opts.spacing?.arabicLeading ?? 1.9);
    la = mk(input.latin, Math.max(18, Math.round(trSize * 0.9)), 'italic 500', CARD_FONTS.sans, 1.46);
    tr = mk(input.translation, trSize, opts.uprightTranslation ? '500' : 'italic 500', CARD_FONTS.sans, 1.52);
    rf = mk(input.reference, rfSize, '500', CARD_FONTS.sans, 1.42);
    const totalHeight = positionBlocks([ar, la, tr, rf], gaps);
    if (totalHeight <= maxHeight) {
      return { arabic: ar, latin: la, translation: tr, reference: rf, totalHeight, truncated: false };
    }
  }

  let truncated = false;
  const trim = (b: ComputedCardBlock | null, maxLines: number): ComputedCardBlock | null => {
    if (!b || b.lines.length <= maxLines) return b;
    const lines = b.lines.slice(0, maxLines);
    const last = lines.length - 1;
    const text = (lines[last] ?? '').replace(/[.,;:\s]+$/, '');
    lines[last] = ellipsizeCardLine(text, contentWidth, (line) => measure(b.fontSpec, line));
    truncated = true;
    return { ...b, lines };
  };
  rf = trim(rf, 2);
  const gapLa = ar && la ? gaps[1] : 0;
  const gapTr = tr && (ar || la) ? gaps[2] : 0;
  const referenceHeight = rf ? rf.lines.length * rf.lineHeight + (ar || la || tr ? gaps[3] : 0) : 0;
  const avail = maxHeight - referenceHeight - gapLa - gapTr;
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
  const totalHeight = positionBlocks([ar, la, tr, rf], gaps);
  return { arabic: ar, latin: la, translation: tr, reference: rf, totalHeight, truncated };
}
