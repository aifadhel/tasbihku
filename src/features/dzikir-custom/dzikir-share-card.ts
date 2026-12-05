import { drawCardFooter } from './dzikir-card-footer.js';
import { type ComputedCardBlock, computeCardTypography, ellipsizeCardLine } from './dzikir-card-layout.js';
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

async function awaitCardFonts(arabic: string): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 2000));
  const loaders = Promise.allSettled([
    document.fonts.load(`400 92px ${CARD_FONTS.arabic}`, arabic),
    document.fonts.load(`italic 500 32px ${CARD_FONTS.sans}`),
    document.fonts.load(`500 38px ${CARD_FONTS.sans}`),
    document.fonts.load(`700 42px ${CARD_FONTS.sans}`),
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
): void {
  ctx.save();
  ctx.font = block.fontSpec;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const metrics = block.lines.map((line) => ctx.measureText(line));
  const ascent = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent));
  const descent = Math.max(...metrics.map((m) => m.actualBoundingBoxDescent));
  const baseline = y + block.top + (block.lineHeight + ascent - descent) / 2;
  for (const [i, line] of block.lines.entries()) {
    ctx.fillText(line, width / 2, baseline + i * block.lineHeight);
  }
  ctx.restore();
}

export async function renderDzikirShareCard(params: RenderDzikirCardParams): Promise<RenderedDzikirCard> {
  await awaitCardFonts(params.arabic);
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

    ctx.fillStyle = palette.panel;
    drawRoundedBox(ctx, geom.cardX, geom.cardY, geom.cardW, geom.cardH, geom.cardRadius);
    ctx.fill();
    ctx.strokeStyle = palette.surfaceBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRectCorners(ctx, geom.cardX + 22, geom.cardY + 22, geom.cardW - 44, geom.cardH - 44, 16, palette, 3.2);

    const count = `${params.target}\u00d7`;
    const meta = params.totalPages > 1 ? `${params.pageNumber}/${params.totalPages} \u2022 ${count}` : count;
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

    const titleWidth = badgeX - left - 24;
    const measureTitle = (text: string) => ctx.measureText(text).width;
    ctx.font = `700 ${geom.titleSize}px ${CARD_FONTS.sans}`;
    if (measureTitle(params.title) > titleWidth) ctx.font = `700 29px ${CARD_FONTS.sans}`;
    const title =
      measureTitle(params.title) > titleWidth
        ? ellipsizeCardLine(params.title, titleWidth, measureTitle)
        : params.title;
    ctx.fillStyle = palette.textPrimary;
    ctx.textAlign = 'left';
    ctx.fillText(title, left, geom.headerY);
    drawOrnamentDivider(ctx, left, geom.dividerY, right, palette, 9, 'rosette');

    const footerBandTop = drawCardFooter(ctx, params, geom, palette);
    const bodyHeight = footerBandTop - 24 - geom.bodyTop;
    const layout = computeCardTypography(
      { arabic: params.arabic, latin: params.latin, translation: params.translation, reference: params.reference },
      (fontSpec, text) => {
        ctx.font = fontSpec;
        return ctx.measureText(text).width;
      },
      {
        maxHeight: bodyHeight,
        contentWidth: geom.contentWidth,
        heroPreset: geom.heroPreset,
        spacing: geom.bodySpacing,
        uprightTranslation: true
      }
    );
    const y = geom.bodyTop + Math.floor((bodyHeight - layout.totalHeight) / 2);
    for (const [block, color, rtl] of [
      [layout.arabic, palette.arabic, true],
      [layout.latin, palette.latin, false],
      [layout.translation, palette.translation, false],
      [layout.reference, palette.reference, false]
    ] as const) {
      if (block) drawBlock(ctx, block, geom.width, y, color, rtl);
    }
    if (layout.reference && layout.reference.top > 0) {
      const dividerY = y + layout.reference.top - geom.bodySpacing.referenceGap / 2;
      drawOrnamentDivider(ctx, geom.width / 2 - 48, dividerY, geom.width / 2 + 48, palette, 3, 'diamond');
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
