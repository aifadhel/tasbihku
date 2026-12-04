import { drawCardFooter } from './dzikir-card-footer.js';
import { type ComputedCardBlock, computeCardTypography } from './dzikir-card-layout.js';
import {
  CARD_FONTS,
  CARD_FORMATS,
  CARD_PALETTES,
  type CardFormat,
  type CardTheme,
  drawCornerOrnaments,
  drawOrnamentDivider,
  drawRoundedBox
} from './dzikir-card-presets.js';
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
    // Layered flat surfaces minimize PNG entropy for compact messaging transfers.
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, geom.width, geom.height);
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 2;
    drawRoundedBox(
      ctx,
      geom.outerPad,
      geom.outerPad,
      geom.width - geom.outerPad * 2,
      geom.height - geom.outerPad * 2,
      28
    );
    ctx.stroke();

    ctx.fillStyle = palette.panel;
    drawRoundedBox(
      ctx,
      geom.innerPad,
      geom.innerPad,
      geom.width - geom.innerPad * 2,
      geom.height - geom.innerPad * 2,
      22
    );
    ctx.fill();
    ctx.strokeStyle = palette.innerHairline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const meta =
      params.totalPages > 1
        ? `${params.pageNumber}/${params.totalPages} \u2022 ${params.target}x`
        : `${params.target}x`;
    ctx.font = `700 24px ${CARD_FONTS.sans}`;
    const badgeW = Math.ceil(ctx.measureText(meta).width + 36);
    const badgeX = geom.width - 96 - badgeW;
    ctx.fillStyle = palette.badgeBg;
    drawRoundedBox(ctx, badgeX, geom.headerY - 23, badgeW, 46, 23);
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.stroke();
    ctx.fillStyle = palette.gold;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(meta, badgeX + badgeW / 2, geom.headerY);

    ctx.font = `700 29px ${CARD_FONTS.sans}`;
    ctx.fillStyle = palette.emerald;
    ctx.textAlign = 'left';
    ctx.fillText(fitHeaderTitle(ctx, params.title, badgeX - 120), 96, geom.headerY);
    drawOrnamentDivider(ctx, 96, geom.dividerY, geom.width - 96, palette, 5);

    const footerBandTop = drawCardFooter(ctx, params, geom, palette);
    drawCornerOrnaments(ctx, geom, palette);
    const bodyHeight = footerBandTop - 26 - geom.bodyTop;
    const layout = computeCardTypography(
      { arabic: params.arabic, latin: params.latin, translation: params.translation, reference: params.reference },
      (fontSpec, text) => {
        ctx.font = fontSpec;
        return ctx.measureText(text).width;
      },
      bodyHeight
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
        drawOrnamentDivider(ctx, geom.width / 2 - 58, y + 18, geom.width / 2 + 58, palette, 4);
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
