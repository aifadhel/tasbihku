import { h, render } from 'preact';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, findMiniNodeById } from '../../../tests/unit/preact-dom-shim.js';
import { ports } from '../../app/ports.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { resetDzikirCustomStore } from './dzikir-custom.store.js';
import * as qrScanner from './dzikir-qr-scanner.js';
import receiveI18n from './dzikir-receive.i18n.json';
import {
  confirmSaveReceivedDzikir,
  importDzikirFromCameraScan,
  setReceiveCustomName,
  showReceivePreview,
  toggleReceiveRenaming
} from './dzikir-receive.logic.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import { importDzikirFromImageFiles } from './dzikir-receive-batch.js';
import shareI18n from './dzikir-share.i18n.json';
import { cancelReceiveBatchScan, receiveModalState } from './dzikir-share.store.js';
import { encodeCompactDzikirPayload } from './dzikir-share-compact.js';
import { handleShareTargetInbox, SHARE_INBOX_CACHE, SHARE_INBOX_PREFIX } from './dzikir-share-target.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

describe('dzikir batch QR import, camera resilience, preview rename, and SW share target (D5-D8)', () => {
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

  it('orders batch QR cards by pageNumber, rejects SVG/mismatches, and cancels cleanly', async () => {
    const t2 = await encodeCompactDzikirPayload(
      { name: 'Rangkaian', pages: [{ arabic: '٢', latin: '', translation: 'Dua', reference: '', target: 33 }] },
      2
    );
    const t1 = await encodeCompactDzikirPayload(
      { name: 'Rangkaian', pages: [{ arabic: '١', latin: '', translation: 'Satu', reference: '', target: 33 }] },
      1
    );
    const tOther = await encodeCompactDzikirPayload({
      name: 'Lain',
      pages: [{ arabic: '٣', latin: '', translation: 'Tiga', reference: '', target: 33 }]
    });
    const map: Record<string, string> = { 'b.png': `#d=${t2}`, 'a.png': `#d=${t1}`, 'o.png': `#d=${tOther}` };
    vi.spyOn(qrScanner, 'decodeQrFromImageFile').mockImplementation(async (f) => map[f.name] ?? null);

    receiveModalState.value = { ...receiveModalState.value, open: true, activeTab: 'image', view: 'input' };
    await importDzikirFromImageFiles([
      new File(['2'], 'b.png', { type: 'image/png' }),
      new File(['x'], 'bad.svg', { type: 'image/svg+xml' }),
      new File(['o'], 'o.png', { type: 'image/png' }),
      new File(['1'], 'a.png', { type: 'image/png' })
    ]);
    expect(receiveModalState.value.view).toBe('preview');
    expect(receiveModalState.value.pending?.pages.map((p) => p.arabic)).toEqual(['١', '٢']);
    expect(receiveModalState.value.batchNotice).toContain('2 dari 4');

    resetDzikirCustomStore();
    receiveModalState.value = { ...receiveModalState.value, open: true, activeTab: 'image', view: 'input' };
    vi.spyOn(qrScanner, 'decodeQrFromImageFile').mockImplementation(async () => {
      cancelReceiveBatchScan();
      return `#d=${t1}`;
    });
    await importDzikirFromImageFiles([
      new File(['1'], 'a.png', { type: 'image/png' }),
      new File(['2'], 'b.png', { type: 'image/png' })
    ]);
    expect(receiveModalState.value.view).toBe('input');
  });

  it('vibrates only on valid QR and clears SW share_target inbox (including expired entries)', async () => {
    const vibrateSpy = vi.spyOn(ports.media, 'vibrate').mockImplementation(() => true);
    expect(await importDzikirFromCameraScan('https://example.com/nope')).toBe(false);
    expect(vibrateSpy).not.toHaveBeenCalled();

    const tok = await encodeCompactDzikirPayload({
      name: 'Cam',
      pages: [{ arabic: 'س', latin: '', translation: 'Arti', reference: '', target: 33 }]
    });
    expect(await importDzikirFromCameraScan(`https://tasbihku.app/#d=${tok}`)).toBe(true);
    expect(vibrateSpy).toHaveBeenCalledWith(40);

    const store = new Map<string, Response>([
      [`${SHARE_INBOX_PREFIX}meta.json`, new Response(JSON.stringify({ createdAt: Date.now(), count: 0, text: tok }))]
    ]);
    const delSpy = vi.fn(async () => true);
    vi.stubGlobal('caches', {
      open: async (n: string) => {
        expect(n).toBe(SHARE_INBOX_CACHE);
        return { match: async (k: string) => store.get(k) };
      },
      delete: delSpy
    });
    expect(await handleShareTargetInbox()).toBe(true);
    expect(delSpy).toHaveBeenCalledWith(SHARE_INBOX_CACHE);
    expect(receiveModalState.value.pending?.name).toBe('Cam');

    store.set(
      `${SHARE_INBOX_PREFIX}meta.json`,
      new Response(JSON.stringify({ createdAt: Date.now() - 400_000, count: 0, text: tok }))
    );
    expect(await handleShareTargetInbox()).toBe(false);
    expect(delSpy).toHaveBeenCalledTimes(2);
  });

  it('keeps #receive-preview-name as text and applies optional rename only to Save as New', async () => {
    state.customList = [
      {
        id: 'dup',
        name: 'Wirid Lama',
        pages: [{ id: 1, arabic: 'س', latin: '', translation: '', reference: '', target: 33 }]
      }
    ];
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirReceiveModalView, null), host as unknown as Element);

    showReceivePreview({
      name: 'Wirid Lama',
      pages: [{ arabic: 'س', latin: '', translation: 'A', reference: '', target: 33 }]
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(findMiniNodeById(host, 'receive-preview-name')?.tagName).toBe('DIV');

    toggleReceiveRenaming();
    setReceiveCustomName('Wirid Salinan');
    confirmSaveReceivedDzikir('replace');
    expect(state.customList[0]?.name).toBe('Wirid Lama');

    showReceivePreview({
      name: 'Wirid Lama',
      pages: [{ arabic: 'س', latin: '', translation: 'A', reference: '', target: 33 }]
    });
    toggleReceiveRenaming();
    setReceiveCustomName('Wirid Salinan');
    confirmSaveReceivedDzikir('new');
    expect(state.customList[1]?.name).toBe('Wirid Salinan');
    render(null, host as unknown as Element);
  });
});
