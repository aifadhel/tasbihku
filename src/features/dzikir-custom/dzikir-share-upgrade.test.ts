import { h, render } from 'preact';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, type MiniDomNode } from '../../../tests/unit/preact-dom-shim.js';
import { registerCommand } from '../../app/command-bus.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { DzikirPlayerView } from '../dzikir-guided/dzikir-guided.ui.js';
import { computeCardTypography } from './dzikir-card-layout.js';
import { CARD_FORMATS, CARD_PALETTES } from './dzikir-card-presets.js';
import { resetDzikirCustomStore } from './dzikir-custom.store.js';
import { CustomDzikirListView } from './dzikir-list.ui.js';
import receiveI18n from './dzikir-receive.i18n.json';
import shareI18n from './dzikir-share.i18n.json';
import { setShareCardTheme } from './dzikir-share.logic.js';
import { shareModalState } from './dzikir-share.store.js';
import * as shareActions from './dzikir-share-actions.js';
import { prepareCarouselCards, sendPreparedCarouselCards } from './dzikir-share-carousel.js';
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

const findNodes = (root: MiniDomNode, pred: (n: MiniDomNode) => boolean): MiniDomNode[] => {
  const out: MiniDomNode[] = pred(root) ? [root] : [];
  for (const c of root.childNodes) out.push(...findNodes(c, pred));
  return out;
};

const page = (arabic: string) => ({ arabic, latin: '', translation: '', reference: '', target: 33 });

describe('dzikir share studio upgrades (D1-D4, D8)', () => {
  beforeAll(() => {
    registerTranslations(shareI18n);
    registerTranslations(receiveI18n);
  });

  beforeEach(() => {
    vi.stubGlobal('document', Object.assign(createMiniDocument(), { body: createMiniDomNode(1, 'body') }));
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    state.language = 'id';
    state.customList = [];
    resetDzikirCustomStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('supports 9:16 Story safe-zone & 1:1 Square geometry, Parchment palette, and hero + opt-in Latin typography', () => {
    const story = CARD_FORMATS.story;
    expect(CARD_FORMATS.feed.height).toBe(1350);
    expect(story.height).toBe(1920);
    expect(CARD_FORMATS.square.width).toBe(1080);
    expect(CARD_FORMATS.square.height).toBe(1080);
    // Story card frame clears top >=220px & bottom >=270px social UI overlays; Feed stays inside 3:4 grid safe zone
    expect(story.cardY).toBeGreaterThanOrEqual(220);
    expect(story.headerY).toBeGreaterThanOrEqual(280);
    expect(story.height - (story.cardY + story.cardH)).toBeGreaterThanOrEqual(270);
    expect(story.height - story.footerBottom).toBeGreaterThanOrEqual(300);
    expect(CARD_FORMATS.feed.cardX + CARD_FORMATS.feed.padX).toBeGreaterThanOrEqual(110);
    expect(CARD_PALETTES.parchment.panel).toBe('#f6f1e4');
    expect(CARD_PALETTES.parchment.arabic).toBe('#132a20');

    const storyHero = computeCardTypography(
      { arabic: 'سُبْحَانَ اللَّهِ', latin: 'Subhanallah', translation: 'Maha Suci Allah', reference: '' },
      measure,
      { maxHeight: 900, contentWidth: CARD_FORMATS.story.contentWidth, heroPreset: CARD_FORMATS.story.heroPreset }
    );
    expect(storyHero.arabic?.fontSize).toBe(92);
    expect(storyHero.latin?.lines).toEqual(['Subhanallah']);
    expect(computeCardTypography({ arabic: 'س', translation: 'Arti', reference: '' }, measure).latin).toBeNull();
  });

  it('round-trips optional 1..50 pageNumber hint and rejects invalid pageNumber', async () => {
    const multi = {
      name: 'Wirid Panjang',
      pages: Array.from({ length: 12 }, (_, i) => ({
        arabic: `ذِكْر ${i + 1} ${'س'.repeat(30)}`,
        latin: `latin-${i}`,
        translation: `Arti unik ${(i * 997 + 17).toString(36)} ${(i * 7919).toString(16)}`,
        reference: `HR ${i}`,
        target: 33
      }))
    };
    const qr = await selectQrShareTarget(multi, 3, 'https://tasbihku.app/', 'page');
    expect(qr.qrMode).toBe('page');
    const tok = extractDzikirPayloadFromInput(qr.qrUrl ?? '') ?? '';
    const v = validateDzikirPayload(await decodeAnyDzikirPayload(tok));
    expect(v.valid && v.sanitized.pageNumber).toBe(4);

    const bad = validateDzikirPayload({ name: 'T', pageNumber: 99, pages: [{ arabic: 'x', target: 33 }] });
    expect(bad.valid && bad.sanitized.pageNumber).toBeUndefined();
  });

  it('copies PNG via ClipboardItem Promise, formats full text+link, and runs 2-step carousel share', async () => {
    expect(shareActions.buildPngFilename('Wirid Pagi', 'p2')).toBe('tasbihku-wirid-pagi-p2.png');
    const txt = shareActions.buildFullShareTextWithLink(
      { name: 'Wirid', pages: [{ arabic: 'أ', translation: 'Arti', reference: 'Ref', target: 33 }] },
      'https://tasbihku.app/#d=z.abc',
      'id'
    );
    expect(txt).toContain('https://tasbihku.app/#d=z.abc');

    const write = vi.fn(async () => {});
    const shareSpy = vi.fn(async () => {});
    class MockClipboardItem {
      readonly items: Record<string, Promise<Blob>>;
      constructor(items: Record<string, Promise<Blob>>) {
        this.items = items;
      }
    }
    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    vi.stubGlobal('navigator', { clipboard: { write }, share: shareSpy, canShare: () => true });
    const blob = new Blob(['png'], { type: 'image/png' });
    shareModalState.value = {
      ...shareModalState.value,
      open: true,
      itemId: 'm1',
      title: 'Wirid',
      totalPages: 2,
      cardBlob: blob
    };
    await shareActions.copyCardImage();
    expect(write).toHaveBeenCalledTimes(1);

    state.customList = [{ id: 'm1', name: 'Wirid', pages: [page('١'), page('٢')] }];
    vi.spyOn(shareActions, 'renderPageCardBlob').mockImplementation(async (_it, idx) => ({
      blob,
      target: { fullToken: 't', fullUrl: '#d=t', qrUrl: '#d=t', qrMode: 'full', ecc: 'medium', canQrFitAll: true },
      qrMode: 'full',
      pageIndex: idx,
      truncated: false
    }));
    await prepareCarouselCards();
    expect(shareModalState.value.carouselStatus).toBe('ready');
    expect(shareModalState.value.preparedFiles).toHaveLength(2);
    sendPreparedCarouselCards();
    expect(shareSpy).toHaveBeenCalledTimes(1);

    setShareCardTheme('parchment');
    expect(shareModalState.value.carouselStatus).toBe('idle');
    expect(shareModalState.value.preparedFiles).toBeNull();
  });

  it('exposes Receive CTA on empty custom list and Share button only on custom player', () => {
    registerCommand('dzikir:open-receive', vi.fn());
    registerCommand('dzikir:share', vi.fn());
    const host = createMiniDomNode(1, 'div');
    render(h(CustomDzikirListView, null), host as unknown as Element);
    expect(findNodes(host, (n) => n.tagName === 'BUTTON')).toHaveLength(2);

    state.playerType = 'pagi';
    state.playerId = null;
    render(h(DzikirPlayerView, null), host as unknown as Element);
    expect(
      findNodes(host, (n) => String(n.className || n.attrs.class || '').includes('player-share-btn'))
    ).toHaveLength(0);

    state.playerType = 'custom';
    state.playerId = 'c-1';
    state.customList = [{ id: 'c-1', name: 'Wirid', pages: [page('أ')] }];
    render(h(DzikirPlayerView, null), host as unknown as Element);
    expect(
      findNodes(host, (n) => String(n.className || n.attrs.class || '').includes('player-share-btn'))
    ).toHaveLength(1);
    render(null, host as unknown as Element);
  });
});
