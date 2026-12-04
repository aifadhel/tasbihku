import { h, render } from 'preact';
import encodeQR from 'qr';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, findMiniNodeById } from '../../../tests/unit/preact-dom-shim.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { CARD_PALETTE, computeCardTypography, wrapBalancedLines, wrapTextLines } from './dzikir-card-layout.js';
import { receiveModalState, resetDzikirCustomStore } from './dzikir-custom.store.js';
import { decodeQrFromImageFile } from './dzikir-qr-scanner.js';
import { confirmSaveReceivedDzikir, findDuplicateCustomDzikir, showReceivePreview } from './dzikir-receive.logic.js';
import shareI18n from './dzikir-share.i18n.json';
import { DzikirShareModalsView } from './dzikir-share.ui.js';
import { buildShareCaption } from './dzikir-share-actions.js';
import { extractDzikirPayloadFromInput, validateDzikirPayload } from './dzikir-share-codec.js';
import { decodeAnyDzikirPayload, selectQrShareTarget } from './dzikir-share-compact.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

const measure = (fontSpec: string, text: string): number =>
  text.length * Number(fontSpec.match(/(\d+)px/)?.[1] ?? 24) * 0.48;

describe('dzikir share card manuscript polish, screenshot scanner, and duplicate guard', () => {
  beforeAll(() => {
    const doc = Object.assign(createMiniDocument(), { body: createMiniDomNode(1, 'body') });
    vi.stubGlobal('document', doc);
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    registerTranslations(shareI18n);
  });

  beforeEach(() => {
    state.language = 'id';
    state.customList = [];
    resetDzikirCustomStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('balances wrapped lines to avoid orphan widow words and matches dhikr player typography', () => {
    const fourWords = 'aaaa bbbb cccc dddd';
    const greedy = wrapTextLines(fourWords, 15, () => 1, '400 20px sans');
    const fixedMeasure = (_f: string, s: string): number => s.length;
    expect(wrapTextLines(fourWords, 15, fixedMeasure, 'f')).toEqual(['aaaa bbbb cccc', 'dddd']);
    expect(wrapBalancedLines(fourWords, 15, fixedMeasure, 'f')).toEqual(['aaaa bbbb', 'cccc dddd']);
    expect(greedy.length).toBe(1);

    const layout = computeCardTypography(
      { arabic: 'سُبْحَانَ اللَّهِ', translation: 'Maha Suci Allah', reference: 'HR. Muslim' },
      measure
    );
    expect(layout.arabic?.fontSpec).toMatch(/^400 72px "Amiri Quran"/);
    expect(layout.translation?.fontSpec).toMatch(/^italic 500 32px /);
    expect(layout.reference?.fontSpec).toMatch(/^500 24px /);
    expect(CARD_PALETTE.arabic).toBe('#dcc48c');
    expect(CARD_PALETTE.translation).toBe('#c5cfc8');
    expect(CARD_PALETTE.reference).toBe('#9ca8a1');
    expect(CARD_PALETTE.qrLight).toBe('#f4efe2');
  });

  it('switches QR payload scope explicitly to active page and omits Latin from social caption', async () => {
    const multi = {
      name: 'Wirid Ringkas',
      pages: [
        { arabic: 'سُبْحَانَ اللَّهِ', latin: 'LATIN_SKIP_1', translation: 'Maha Suci Allah', reference: 'QS 1', target: 33 },
        {
          arabic: 'الْحَمْدُ لِلَّهِ',
          latin: 'LATIN_SKIP_2',
          translation: 'Segala puji bagi Allah',
          reference: 'QS 2',
          target: 33
        }
      ]
    };
    const autoTarget = await selectQrShareTarget(multi, 1, 'https://tasbihku.app/', 'auto');
    expect(autoTarget.qrMode).toBe('full');

    const pageTarget = await selectQrShareTarget(multi, 1, 'https://tasbihku.app/', 'page');
    expect(pageTarget.qrMode).toBe('page');
    expect(pageTarget.fullUrl).toBe(autoTarget.fullUrl);
    const decoded = validateDzikirPayload(
      await decodeAnyDzikirPayload(extractDzikirPayloadFromInput(pageTarget.qrUrl ?? '') ?? '')
    );
    expect(decoded.valid && decoded.sanitized.pages).toHaveLength(1);
    expect(decoded.valid && decoded.sanitized.pages[0]?.arabic).toBe('الْحَمْدُ لِلَّهِ');

    const caption = buildShareCaption(multi, 1, 'id');
    expect(caption).toContain('Wirid Ringkas (2/2 • 33x)');
    expect(caption).toContain('الْحَمْدُ لِلَّهِ');
    expect(caption).toContain('"Segala puji bagi Allah"');
    expect(caption).toContain('QS 2');
    expect(caption).not.toContain('LATIN_SKIP_2');
  });

  it('recovers a low-contrast centered QR from a tall chat screenshot via multi-pass luminance stretch', async () => {
    const url = 'https://tasbihku.app/#d=c.WzEsMl0';
    const matrix = encodeQR(url, 'raw', { ecc: 'medium', border: 4 });
    const scale = 3;
    const qrSide = matrix.length * scale;
    const W = 500;
    const H = 1000;
    const src = new Uint8ClampedArray(W * H * 4).fill(18);
    const ox = Math.floor((W - qrSide) / 2);
    const oy = Math.floor((H - qrSide) / 2);
    for (let y = 0; y < qrSide; y++) {
      for (let x = 0; x < qrSide; x++) {
        const dark = Boolean(matrix[Math.floor(y / scale)]?.[Math.floor(x / scale)]);
        const v = dark ? 42 : 76; // Low contrast range (span 34) forces luminance stretch fallback
        const p = ((oy + y) * W + (ox + x)) * 4;
        src.set([v, v, v, 255], p);
      }
    }
    vi.stubGlobal('createImageBitmap', async () => ({ width: W, height: H, close: () => {} }));
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag !== 'canvas') return origCreate(tag);
      let buf = new Uint8ClampedArray(4);
      const el = { width: 1, height: 1, getContext: () => ctx };
      const ctx = {
        drawImage(
          _s: unknown,
          sx: number,
          sy: number,
          sw: number,
          sh: number,
          _x: number,
          _y: number,
          dw: number,
          dh: number
        ) {
          buf = new Uint8ClampedArray(dw * dh * 4);
          for (let y = 0; y < dh; y++) {
            const srcY = Math.min(H - 1, Math.floor(sy + (y * sh) / dh));
            for (let x = 0; x < dw; x++) {
              const sp = (srcY * W + Math.min(W - 1, Math.floor(sx + (x * sw) / dw))) * 4;
              buf.set([src[sp] ?? 0, src[sp + 1] ?? 0, src[sp + 2] ?? 0, 255], (y * dw + x) * 4);
            }
          }
        },
        getImageData: () => ({ width: el.width, height: el.height, data: buf }),
        putImageData: (img: { data: Uint8ClampedArray }) => {
          buf.set(img.data);
        }
      };
      return el as unknown as HTMLCanvasElement;
    }) as typeof document.createElement);

    const decoded = await decodeQrFromImageFile(new File(['img'], 'wa-tall.png', { type: 'image/png' }));
    expect(decoded).toBe(url);
  });

  it('detects existing duplicates and supports Replace Existing vs Save as New in Preview UI', async () => {
    state.customList = [
      {
        id: 'keep-1',
        name: 'Tasbih Sore',
        pages: [{ id: 'p1', arabic: 'سُبْحَانَ اللَّهِ', latin: '', translation: 'Old', reference: '', target: 33 }]
      }
    ];
    const incoming = {
      name: 'Tasbih Sore Baru',
      pages: [{ arabic: 'سُبْحَانَ اللَّهِ', latin: '', translation: 'New', reference: 'HR. Bukhari', target: 100 }]
    };
    expect(findDuplicateCustomDzikir(incoming)?.id).toBe('keep-1');

    const host = createMiniDomNode(1, 'div');
    render(h(DzikirShareModalsView, null), host as unknown as Element);
    showReceivePreview(incoming);
    await new Promise((r) => setTimeout(r, 0));
    expect(receiveModalState.value.duplicateId).toBe('keep-1');
    expect(findMiniNodeById(host, 'receive-modal-preview-view')).toBeTruthy();

    confirmSaveReceivedDzikir('replace');
    expect(state.customList).toHaveLength(1);
    expect(state.customList[0]?.id).toBe('keep-1');
    expect(state.customList[0]?.name).toBe('Tasbih Sore Baru');

    showReceivePreview(incoming);
    confirmSaveReceivedDzikir('new');
    expect(state.customList).toHaveLength(2);
    render(null, host as unknown as Element);
  });
});
