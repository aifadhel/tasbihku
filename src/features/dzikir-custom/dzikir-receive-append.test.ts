import { h, render } from 'preact';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, findMiniNodeById } from '../../../tests/unit/preact-dom-shim.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { receiveModalState, resetDzikirCustomStore } from './dzikir-custom.store.js';
import {
  confirmAppendReceivedDzikir,
  confirmSaveReceivedDzikir,
  setAppendTargetId,
  showReceivePreview
} from './dzikir-receive.logic.js';
import { DzikirReceiveModalView } from './dzikir-receive.ui.js';
import { computeAppendPlan, MAX_CUSTOM_PAGES, mergePagesIntoTarget, pageSignature } from './dzikir-receive-merge.js';
import shareI18n from './dzikir-share.i18n.json';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

const p1 = {
  arabic: 'سُبْحَانَ اللَّهِ',
  latin: 'Subhanallah',
  translation: 'Maha Suci Allah',
  reference: 'HR. Muslim',
  target: 33
};
const p2 = {
  arabic: 'الْحَمْدُ لِلَّهِ',
  latin: 'Alhamdulillah',
  translation: 'Segala puji bagi Allah',
  reference: 'HR. Bukhari',
  target: 33
};
const p3 = {
  arabic: 'اللَّهُ أَكْبَرُ',
  latin: 'Allahu Akbar',
  translation: 'Allah Mahabesar',
  reference: 'HR. Ahmad',
  target: 34
};

describe('dzikir receive append pages to existing sequence and duplicate filtering', () => {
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

  it('rebuilds a multi-page sequence sequentially by auto-matching name and appending pages', () => {
    showReceivePreview({ name: 'Wirid Pagi', pages: [p1] });
    confirmSaveReceivedDzikir('new');
    expect(state.customList).toHaveLength(1);
    const savedId = state.customList[0]?.id;

    showReceivePreview({ name: 'Wirid Pagi', pages: [p2] });
    expect(receiveModalState.value.duplicateId).toBe(savedId);
    expect(receiveModalState.value.appendTargetId).toBe(savedId);
    confirmAppendReceivedDzikir();

    expect(state.customList).toHaveLength(1);
    expect(state.customList[0]?.id).toBe(savedId);
    expect(state.customList[0]?.pages).toHaveLength(2);
    expect(state.customList[0]?.pages?.[0]?.arabic).toBe(p1.arabic);
    expect(state.customList[0]?.pages?.[1]?.arabic).toBe(p2.arabic);
  });

  it('automatically skips exact duplicate pages while preserving distinct repeat Arabic variants', () => {
    const page0 = {
      id: 10,
      arabic: p1.arabic,
      latin: p1.latin,
      translation: { id: 'Maha Suci Allah', en: '' },
      reference: p1.reference,
      target: 33
    };
    const existing = { id: 'seq-1', name: 'Wirid', pages: [page0] };
    expect(pageSignature(page0)).toBe(pageSignature(p1));

    const mixedPlan = computeAppendPlan(existing, {
      name: 'Wirid',
      pages: [p1, { ...p1, target: 100 }, p2]
    });
    expect(mixedPlan.skippedCount).toBe(1);
    expect(mixedPlan.addPages).toHaveLength(2);
    expect(mixedPlan.addPages[0]?.target).toBe(100);
    expect(mixedPlan.addPages[1]?.arabic).toBe(p2.arabic);

    const allDupPlan = computeAppendPlan(existing, { name: 'Wirid', pages: [p1] });
    expect(allDupPlan.addPages).toHaveLength(0);
    expect(allDupPlan.skippedCount).toBe(1);
  });

  it('supports switching target sequence via setAppendTargetId, avoids ID collisions, and enforces 50-page limit', () => {
    const futureId = Date.now() + 9000;
    state.customList = [
      { id: 'a', name: 'Pertama', pages: [{ ...p1, id: futureId, translation: { id: 'T1', en: '' } }] },
      { id: 'b', name: 'Kedua', pages: [{ ...p2, id: 2, translation: { id: 'T2', en: '' } }] }
    ];

    showReceivePreview({ name: 'Kiriman Baru', pages: [p3] });
    expect(receiveModalState.value.appendTargetId).toBe('a');
    setAppendTargetId('b');
    confirmAppendReceivedDzikir();

    expect(state.customList[0]?.pages).toHaveLength(1);
    expect(state.customList[1]?.pages).toHaveLength(2);
    expect(state.customList[1]?.pages?.[1]?.arabic).toBe(p3.arabic);

    const targetA = state.customList[0];
    expect(targetA).toBeTruthy();
    if (targetA) {
      const merged = mergePagesIntoTarget(targetA, [{ ...p2, id: futureId, translation: { id: 'X', en: '' } }]);
      expect(merged.pages?.[1]?.id).toBeGreaterThan(futureId);
    }

    const full = {
      id: 'cap',
      name: 'Penuh',
      pages: Array.from({ length: MAX_CUSTOM_PAGES }, (_, i) => ({
        ...p1,
        id: i + 1,
        target: i + 1,
        translation: { id: 'A', en: '' }
      }))
    };
    expect(computeAppendPlan(full, { name: 'Penuh', pages: [p3] }).capped).toBe(true);
  });

  it('renders sequence picker and Append CTA cleanly in Receive Preview UI', async () => {
    state.customList = [
      { id: 's1', name: 'Rangkaian Utama', pages: [{ ...p1, id: 1, translation: { id: 'Maha Suci Allah', en: '' } }] }
    ];
    const host = createMiniDomNode(1, 'div');
    render(h(DzikirReceiveModalView, null), host as unknown as Element);

    showReceivePreview({ name: 'Rangkaian Utama', pages: [p1] });
    await new Promise((r) => setTimeout(r, 0));
    const selectNode = findMiniNodeById(host, 'receive-append-target');
    expect(selectNode).toBeTruthy();

    showReceivePreview({ name: 'Rangkaian Utama', pages: [p2] });
    await new Promise((r) => setTimeout(r, 0));
    expect(findMiniNodeById(host, 'receive-modal-preview-view')).toBeTruthy();
    render(null, host as unknown as Element);
  });
});
