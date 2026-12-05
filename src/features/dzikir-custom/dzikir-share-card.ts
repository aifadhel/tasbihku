import { drawCardFooter } from './dzikir-card-footer.js';
import { type ComputedCardBlock, computeCardTypography } from './dzikir-card-layout.js';
import { drawOrnamentDivider, drawRectCorners, drawRoundedBox } from './dzikir-card-ornaments.js';
import { CARD_FONTS, CARD_FORMATS, CARD_PALETTES, type CardFormat, type CardTheme } from './dzikir-card-presets.js';
import type { QrEccLevel, QrShareMode } from './dzikir-share-compact.js';

export interface RenderDzikirCardParams {
  title: string;
  arabic: string;
  latin?: string;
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
  format?: CardFormat;
  theme?: CardTheme;
}

export interface RenderedDzikirCard {
  blob: Blob;
  width: number;
  height: number;
  qrMode: QrShareMode;
  truncated: boolean;
}

async function awaitCardFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));
  const loaders = Promise.allSettled([
    document.fonts.load('400 84px "Amiri Quran"'),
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
  width: number,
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
    ctx.fillText(line, width / 2, curY);
    curY += block.lineHeight;
  }
  ctx.restore();
  return curY;
}

function fitHeaderTitle(ctx: CanvasRenderingContext2D, raw: string, maxWidth: number): string {
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let cut = raw;
  while (cut.length > 1 && ctx.measureText(`${cut}\u2026`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}\u2026`;
}

export async function renderDzikirShareCard(params: RenderDzikirCardParams): Promise<RenderedDzikirCard> {
  await awaitCardFonts();
  const geom = CARD_FORMATS[params.format ?? 'feed'];
  const palette = CARD_PALETTES[params.theme ?? 'emerald'];
  const canvas = document.createElement('canvas');
  canvas.width = geom.width;
  canvas.height = geom.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  try {
    const left = geom.cardX + geom.padX;
    const right = geom.cardX + geom.cardW - geom.padX;
    // Layered flat surfaces minimize PNG entropy for compact messaging transfers.
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, geom.width, geom.height);
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    drawRoundedBox(
      ctx,
      geom.matteInset,
      geom.matteInset,
      geom.width - geom.matteInset * 2,
      geom.height - geom.matteInset * 2,
      30
    );
    ctx.stroke();
    if (geom.cardY > 120) {
      const mOff = geom.matteInset + 22;
      drawRectCorners(ctx, mOff, mOff, geom.width - mOff * 2, geom.height - mOff * 2, 16, palette, 2.5);
    }

    ctx.fillStyle = palette.panel;
    drawRoundedBox(ctx, geom.cardX, geom.cardY, geom.cardW, geom.cardH, geom.cardRadius);
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = palette.innerHairline;
    ctx.lineWidth = 1.5;
    drawRoundedBox(
      ctx,
      geom.cardX + 14,
      geom.cardY + 14,
      geom.cardW - 28,
      geom.cardH - 28,
      Math.max(12, geom.cardRadius - 8)
    );
    ctx.stroke();

    const meta =
      params.totalPages > 1
        ? `${params.pageNumber}/${params.totalPages} \u2022 ${params.target}x`
        : `${params.target}x`;
    ctx.font = `700 24px ${CARD_FONTS.sans}`;
    const badgeW = Math.ceil(ctx.measureText(meta).width + 36);
    const badgeX = right - badgeW;
    ctx.fillStyle = palette.badgeBg;
    drawRoundedBox(ctx, badgeX, geom.headerY - 22, badgeW, 44, 10);
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.stroke();
    ctx.fillStyle = palette.gold;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(meta, badgeX + badgeW / 2, geom.headerY);

    ctx.font = `700 29px ${CARD_FONTS.sans}`;
    if (ctx.measureText(params.title).width > badgeX - left - 20) ctx.font = `700 26px ${CARD_FONTS.sans}`;
    ctx.fillStyle = palette.emerald;
    ctx.textAlign = 'left';
    ctx.fillText(fitHeaderTitle(ctx, params.title, badgeX - left - 20), left, geom.headerY);
    drawOrnamentDivider(ctx, left, geom.dividerY, right, palette, 9, 'rosette');

    const footerBandTop = drawCardFooter(ctx, params, geom, palette);
    drawRectCorners(ctx, geom.cardX + 26, geom.cardY + 26, geom.cardW - 52, geom.cardH - 52, 16, palette, 3.2);
    const bodyHeight = footerBandTop - 30 - geom.bodyTop;
    const layout = computeCardTypography(
      { arabic: params.arabic, latin: params.latin, translation: params.translation, reference: params.reference },
      (fontSpec, text) => {
        ctx.font = fontSpec;
        return ctx.measureText(text).width;
      },
      { maxHeight: bodyHeight, contentWidth: geom.contentWidth, heroPreset: geom.heroPreset }
    );
    let y = geom.bodyTop + Math.floor((bodyHeight - layout.totalHeight) / 2);
    if (layout.arabic) y = drawBlock(ctx, layout.arabic, geom.width, y, palette.arabic, true);
    if (layout.latin) y = drawBlock(ctx, layout.latin, geom.width, y + (layout.arabic ? 22 : 0), palette.latin, false);
    if (layout.translation) {
      const trGap = layout.latin ? 24 : layout.arabic ? 30 : 0;
      y = drawBlock(ctx, layout.translation, geom.width, y + trGap, palette.translation, false);
    }
    if (layout.reference) {
      if (layout.arabic || layout.latin || layout.translation) {
        drawOrnamentDivider(ctx, geom.width / 2 - 58, y + 18, geom.width / 2 + 58, palette, 4, 'diamond');
        y += 38;
      }
      drawBlock(ctx, layout.reference, geom.width, y, palette.reference, false);
    }

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((res) => (res ? resolve(res) : reject(new Error('PNG export failed'))), 'image/png')
    );
    return { blob, width: geom.width, height: geom.height, qrMode: params.qrMode, truncated: layout.truncated };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
