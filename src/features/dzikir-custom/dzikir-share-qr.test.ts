import { h, render } from 'preact';
import encodeQR from 'qr';
import decodeQR from 'qr/decode.js';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMiniDocument,
  createMiniDomNode,
  findMiniNodeById,
  type MiniDomNode
} from '../../../tests/unit/preact-dom-shim.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { computeCardTypography } from './dzikir-card-layout.js';
import { receiveModalState, resetDzikirCustomStore } from './dzikir-custom.store.js';
import { confirmSaveReceivedDzikir, importDzikirFromRawText, setReceiveTab } from './dzikir-receive.logic.js';
import shareI18n from './dzikir-share.i18n.json';
import { DzikirShareModalsView } from './dzikir-share.ui.js';
import { encodeDzikirPayload, extractDzikirPayloadFromInput, validateDzikirPayload } from './dzikir-share-codec.js';
import { decodeAnyDzikirPayload, encodeCompactDzikirPayload, selectQrShareTarget } from './dzikir-share-compact.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

const collectText = (n: MiniDomNode | null): string =>
  !n ? '' : n.nodeType === 3 ? n.data : n.childNodes.map(collectText).join('');

function matrixToRgbaImage(matrix: boolean[][], scale = 4): { width: number; height: number; data: Uint8ClampedArray } {
  const size = matrix.length * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (matrix[Math.floor(y / scale)]?.[Math.floor(x / scale)]) data.set([14, 27, 21], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}

describe('dzikir compact v2 codec, QR round-trip, card typography, and Share/Receive UI', () => {
  beforeAll(() => {
    const doc = Object.assign(createMiniDocument(), { body: createMiniDomNode(1, 'body') });
    vi.stubGlobal('document', doc);
    vi.stubGlobal('requestAnimationFrame', () => 0);
    registerTranslations(shareI18n);
  });

  beforeEach(() => {
    state.language = 'id';
    state.customList = [];
    resetDzikirCustomStore();
  });

  const sample = {
    name: 'Istighfar Pagi',
    pages: [
      {
        arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
        latin: 'Astaghfirullahal azhim',
        translation: { id: 'Aku memohon ampun kepada Allah Yang Maha Agung', en: 'I seek forgiveness from Allah' },
        reference: 'HR. Muslim no. 2702',
        target: 100
      }
    ]
  };

  it('compresses v2 payloads dramatically smaller than v1 and blocks zip-bomb streams >256KB', async () => {
    const v1 = encodeDzikirPayload(sample);
    const v2 = await encodeCompactDzikirPayload(sample);
    expect(v2.startsWith('z.')).toBe(true);
    expect(v2.length).toBeLessThan(v1.length);

    const decoded = await decodeAnyDzikirPayload(v2);
    const validated = validateDzikirPayload(decoded);
    expect(validated.valid).toBe(true);
    if (validated.valid) {
      expect(validated.sanitized.name).toBe('Istighfar Pagi');
      expect(validated.sanitized.pages[0]?.reference).toBe('HR. Muslim no. 2702');
    }

    await expect(decodeAnyDzikirPayload('z.YWJj')).rejects.toThrow();

    const giant = new TextEncoder().encode(JSON.stringify(['Big', [['A'.repeat(280_000), '', '', '', 33]]]));
    const gz = new Uint8Array(
      await new Response(new Blob([giant]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()
    );
    const bin = Array.from(gz, (b) => String.fromCharCode(b)).join('');
    const bombToken = `z.${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
    await expect(decodeAnyDzikirPayload(bombToken)).rejects.toThrow(/safety limit/i);
  });

  it('round-trips compact dzikir through real QR encode/decode pixels back to validated state', async () => {
    const target = await selectQrShareTarget(sample, 0, 'https://tasbihku.app/');
    expect(target.qrMode).toBe('full');
    expect(target.qrUrl).toMatch(/^https:\/\/tasbihku\.app\/#d=z\./);

    const matrix = encodeQR(target.qrUrl as string, 'raw', { ecc: target.ecc, border: 4 });
    const img = matrixToRgbaImage(matrix, 4);
    const qrText = decodeQR(img);
    expect(qrText).toBe(target.qrUrl);

    const token = extractDzikirPayloadFromInput(qrText);
    expect(token).not.toBeNull();
    const validation = validateDzikirPayload(await decodeAnyDzikirPayload(token as string));
    expect(validation.valid).toBe(true);
    if (validation.valid) {
      expect(validation.sanitized.pages[0]?.arabic).toBe(sample.pages[0]?.arabic);
      expect(validation.sanitized.pages[0]?.reference).toBe('HR. Muslim no. 2702');
    }
  });

  it('falls back gracefully across QR capacity tiers (full -> page -> none)', async () => {
    const variedPages = Array.from({ length: 14 }, (_, i) => ({
      arabic: `ذِكْرٌ رَقْمُ ${i + 1} سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ${(i * 97 + 13).toString(36)}`,
      latin: `latin ${i}`,
      translation: `Makna unik ke-${i + 1}: ${(i * 7919 + 104729).toString(36)} ${(i * 3571).toString(16)}`,
      reference: `HR. Bukhari ${6000 + i}`,
      target: 33
    }));
    const pageTier = await selectQrShareTarget(
      { name: 'Wirid Panjang', pages: variedPages },
      2,
      'https://tasbihku.app/'
    );
    expect(pageTier.qrMode).toBe('page');
    expect(pageTier.qrUrl).not.toBeNull();
    const pageToken = extractDzikirPayloadFromInput(pageTier.qrUrl as string);
    const decodedPage = validateDzikirPayload(await decodeAnyDzikirPayload(pageToken as string));
    expect(decodedPage.valid && decodedPage.sanitized.pages).toHaveLength(1);
    expect(decodedPage.valid && decodedPage.sanitized.pages[0]?.reference).toBe('HR. Bukhari 6002');

    let seed = 42;
    const randStr = (len: number) =>
      Array.from({ length: len }, () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return String.fromCharCode(0x621 + (seed % 26));
      }).join('');
    const denseSingle = {
      name: 'Mega Page',
      pages: [{ arabic: randStr(980), translation: randStr(950), reference: randStr(180), target: 1 }]
    };
    const noneTier = await selectQrShareTarget(denseSingle, 0, 'https://tasbihku.app/');
    expect(noneTier.qrMode).toBe('none');
    expect(noneTier.qrUrl).toBeNull();
    expect(noneTier.fullUrl).toContain('#d=z.');
  });

  it('scales card typography adaptively and omits empty sections cleanly', () => {
    const measure = (fontSpec: string, text: string): number =>
      text.length * Number(fontSpec.match(/(\d+)px/)?.[1] ?? 24) * 0.48;
    const shortLayout = computeCardTypography(
      { arabic: 'سُبْحَانَ اللَّهِ', translation: 'Maha Suci Allah', reference: '' },
      measure
    );
    expect(shortLayout.arabic?.fontSize).toBe(72);
    expect(shortLayout.arabic?.fontSpec).toMatch(/^400 72px /);
    expect(shortLayout.reference).toBeNull();
    expect(shortLayout.truncated).toBe(false);

    const longLayout = computeCardTypography(
      {
        arabic: 'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ '.repeat(35),
        translation: 'Allah, tidak ada tuhan selain Dia yang Maha Hidup. '.repeat(28),
        reference: 'QS. Al-Baqarah: 255'
      },
      measure
    );
    expect(longLayout.totalHeight).toBeLessThanOrEqual(768);
    expect(longLayout.truncated).toBe(true);
    expect(longLayout.arabic?.lines.at(-1)).toContain('\u2026');
  });

  it('handles 3-tab Receive UI, imports compact #d=z. token into preview & customList', async () => {
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirShareModalsView, null), host as unknown as Element);
    setReceiveTab('link');
    await new Promise((r) => setTimeout(r, 0));
    expect(receiveModalState.value.activeTab).toBe('link');
    const linkPanel = findMiniNodeById(host, 'recv-panel-link');
    const imgPanel = findMiniNodeById(host, 'recv-panel-image');
    expect(Boolean(linkPanel?.hidden ?? linkPanel?.attrs.hidden)).toBe(false);
    expect(Boolean(imgPanel?.hidden ?? imgPanel?.attrs.hidden)).toBe(true);
    expect(findMiniNodeById(host, 'recv-tab-link')?.attrs['aria-selected']).toBe('true');

    const compactUrl = (await selectQrShareTarget(sample, 0, 'https://tasbihku.app/')).fullUrl;
    expect(await importDzikirFromRawText(compactUrl)).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    const previewText = collectText(findMiniNodeById(host, 'receive-preview-list'));
    expect(previewText).toContain('Aku memohon ampun kepada Allah');
    expect(previewText).toContain('HR. Muslim no. 2702');
    confirmSaveReceivedDzikir();
    expect(state.customList).toHaveLength(1);
    expect(state.customList[0]?.name).toBe('Istighfar Pagi');
    render(null, host as unknown as Element);
  });
});
