import { h, render } from 'preact';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createMiniDocument,
  createMiniDomNode,
  findMiniNodeById,
  type MiniDomNode
} from '../../../tests/unit/preact-dom-shim.js';
import { getLocalizedText, registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { showReceivePreview } from './dzikir-receive.logic.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import shareI18n from './dzikir-share.i18n.json';
import { cardImportLabel } from './dzikir-share.logic.js';
import {
  decodeDzikirPayload,
  encodeDzikirPayload,
  extractDzikirPayloadFromInput,
  regenerateDzikirIds,
  validateDzikirPayload
} from './dzikir-share-codec.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

const collectText = (n: MiniDomNode | null): string => {
  if (!n) return '';
  if (n.nodeType === 3) return n.data;
  return n.childNodes.map(collectText).join('');
};

describe('dzikir-custom Valibot share codec and Preact preview', () => {
  beforeAll(() => {
    vi.stubGlobal('document', createMiniDocument());
    registerTranslations(shareI18n);
  });

  it.each([
    ['id', 'Pindai untuk mengimpor dzikir ini', 'seluruh 5 halaman', 'halaman 3 saja', 'minta tautan'],
    ['en', 'Scan to import this dhikr', 'all 5 pages', 'page 3 only', 'ask the sender']
  ] as const)('describes what the recipient can import in %s', (lang, single, full, page, none) => {
    const previous = state.language;
    try {
      state.language = lang;
      expect(cardImportLabel('full', 1, 1)).toBe(single);
      expect(cardImportLabel('full', 3, 5)).toContain(full);
      expect(cardImportLabel('page', 3, 5)).toContain(page);
      expect(cardImportLabel('none', 3, 5)).toContain(none);
    } finally {
      state.language = previous;
    }
  });

  const sampleDzikir = {
    name: 'Rangkaian Tasbih Pilihan',
    pages: [
      {
        arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
        latin: 'Subhanallahi wa bihamdihi',
        translation: 'Maha Suci Allah dan segala puji bagi-Nya',
        reference: 'HR. Bukhari no. 6405',
        target: 100
      },
      {
        arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
        latin: 'La ilaha illallah wahdahu la syarika lah',
        translation: 'Tidak ada sesembahan yang berhak disembah selain Allah',
        reference: 'HR. Muslim no. 2691',
        target: 10
      }
    ]
  };

  it('encodes and decodes multi-page dzikir preserving UTF-8 Arabic diacritics', () => {
    const token = encodeDzikirPayload(sampleDzikir);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeDzikirPayload(token) as { name: string; pages: Array<{ arabic: string }> };
    expect(decoded.name).toBe(sampleDzikir.name);
    expect(decoded.pages.length).toBe(2);
    expect(decoded.pages[0]?.arabic).toBe(sampleDzikir.pages[0]?.arabic);
    expect(() => encodeDzikirPayload(null)).toThrow();
    expect(() => decodeDzikirPayload('YWJj')).toThrow();
  });

  it('extracts tokens from URLs, query params, short #d=/?d= links, WhatsApp text, raw JSON, and rejects invalid', () => {
    const token = encodeDzikirPayload(sampleDzikir);
    expect(extractDzikirPayloadFromInput(`https://tasbihku.app/#dzikir=${token}`)).toBe(token);
    expect(extractDzikirPayloadFromInput(`https://tasbihku.app/?dzikir=${token}&utm=1`)).toBe(token);
    expect(extractDzikirPayloadFromInput(`https://tasbihku.app/#d=z.${token}.`)).toBe(`z.${token}`);
    expect(extractDzikirPayloadFromInput(`https://tasbihku.app/?d=c.${token}&ref=wa`)).toBe(`c.${token}`);
    expect(extractDzikirPayloadFromInput(`z.${token}`)).toBe(`z.${token}`);
    expect(extractDzikirPayloadFromInput(`Baca:\nhttps://tasbihku.app/#dzikir=${token}\nBerkah!`)).toBe(token);
    expect(extractDzikirPayloadFromInput(token)).toBe(token);
    const fromJson = extractDzikirPayloadFromInput(JSON.stringify(sampleDzikir));
    expect(fromJson).not.toBeNull();
    expect((decodeDzikirPayload(fromJson as string) as { name: string }).name).toBe(sampleDzikir.name);
    expect(extractDzikirPayloadFromInput('')).toBeNull();
    expect(extractDzikirPayloadFromInput('random gibberish')).toBeNull();
  });

  it('validates payloads via Valibot, clamps targets, and rejects >50 pages or blank pages', () => {
    expect(validateDzikirPayload(sampleDzikir).valid).toBe(true);
    expect(validateDzikirPayload({ name: '  ', pages: [{ arabic: 'x' }] }).valid).toBe(false);
    expect(validateDzikirPayload({ name: 'Test', pages: [] }).valid).toBe(false);
    expect(validateDzikirPayload({ name: 'Test', pages: [{ arabic: '', latin: ' ', translation: '' }] }).valid).toBe(
      false
    );
    expect(validateDzikirPayload({ name: 'Big', pages: Array(51).fill({ latin: 'a' }) }).valid).toBe(false);
    const clamped = validateDzikirPayload({
      name: 'Clamp',
      pages: [
        { latin: 'a', target: -5 },
        { latin: 'b', target: 9999999 }
      ]
    });
    expect(clamped.valid).toBe(true);
    if (clamped.valid) {
      expect(clamped.sanitized.pages[0]?.target).toBe(1);
      expect(clamped.sanitized.pages[1]?.target).toBe(99999);
    }
  });

  it('preserves object translations without [object Object] coercion and renders Preact preview', async () => {
    const objDzikir = {
      name: 'Doa Kemudahan Hisab',
      pages: [
        {
          arabic: 'اللهم',
          translation: { id: 'ID teks', en: 'EN text' },
          reference: { id: 'Ref', en: 'Ref' },
          target: 33
        }
      ]
    };
    const decoded = decodeDzikirPayload(encodeDzikirPayload(objDzikir)) as {
      pages: Array<{ translation: { id: string; en: string } }>;
    };
    expect(decoded.pages[0]?.translation).toEqual({ id: 'ID teks', en: 'EN text' });
    const regen = regenerateDzikirIds(objDzikir);
    expect(regen.pages[0]?.id).not.toBe(regen.id);
    expect(getLocalizedText('[object Object]', 'id')).toBe('');

    const validated = validateDzikirPayload(objDzikir);
    expect(validated.valid).toBe(true);
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirReceiveModalView, null), host as unknown as Element);
    if (validated.valid) showReceivePreview(validated.sanitized);
    await new Promise((r) => setTimeout(r, 0));

    const previewListText = collectText(findMiniNodeById(host, 'receive-preview-list'));
    expect(previewListText).toContain('ID teks');
    expect(previewListText).toContain('Ref');
    render(null, host as unknown as Element);
  });
});
