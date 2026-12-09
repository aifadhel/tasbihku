import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn()
}));

vi.mock('../../shared/media.js', () => ({
  vibrate: vi.fn(),
  playTapSound: vi.fn(),
  triggerMilestoneFeedback: vi.fn(),
  isSoundSystemFailed: vi.fn(() => false)
}));

import { h, render } from 'preact';
import { createMiniDocument, createMiniDomNode, findMiniNodeById } from '../../../tests/unit/preact-dom-shim.js';
import { dispatch, registerCommand } from '../../app/command-bus.js';
import { registerTranslations } from '../../shared/i18n.js';
import { state } from '../../shared/store.js';
import { handleDashboardMainBtn, initFeature } from './tasbih-counter.feature.js';
import tasbihI18n from './tasbih-counter.i18n.json';
import { incrementFree, resetFree } from './tasbih-counter.logic.js';
import { freeTargetProgress } from './tasbih-counter.store.js';
import { TasbihDashboardView } from './tasbih-counter.ui.js';

describe('tasbih-counter feature', () => {
  const originalDocument = globalThis.document;

  beforeEach(() => {
    vi.clearAllMocks();
    state.freeCount = 0;
    state.targetLimit = 0;
  });

  afterEach(() => {
    globalThis.document = originalDocument;
  });

  it('registers every rapid consecutive incrementFree tap 1:1 without dropping presses', () => {
    for (let i = 1; i <= 33; i++) {
      expect(incrementFree()).toBe(true);
      expect(state.freeCount).toBe(i);
    }
  });

  it('computes conditional target progress only when targetLimit > 0', () => {
    expect(freeTargetProgress.value).toBeNull();
    state.targetLimit = 33;
    expect(freeTargetProgress.value).toEqual({ inCycle: 0, target: 33, cycles: 0, pct: 0 });
    state.freeCount = 12;
    expect(freeTargetProgress.value).toEqual({ inCycle: 12, target: 33, cycles: 0, pct: 36 });
    state.freeCount = 33;
    expect(freeTargetProgress.value).toEqual({ inCycle: 33, target: 33, cycles: 1, pct: 100 });
    state.freeCount = 34;
    expect(freeTargetProgress.value).toEqual({ inCycle: 1, target: 33, cycles: 1, pct: 3 });
  });

  it('dispatches confirmation modal on resetFree when count > 0', () => {
    const showModalSpy = vi.fn((payload?: unknown) => {
      const p = payload as { onYes?: () => void } | undefined;
      p?.onYes?.();
    });
    registerCommand('ui:show-modal', showModalSpy);
    state.freeCount = 12;
    resetFree();
    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(state.freeCount).toBe(0);
  });

  it('routes free counter commands via command-bus and tracks habit activity', async () => {
    initFeature();
    const trackSpy = vi.fn();
    registerCommand('habits:track-activity', trackSpy);

    handleDashboardMainBtn();
    expect(state.freeCount).toBe(1);
    expect(trackSpy).toHaveBeenCalled();

    await dispatch('tasbih:increment');
    expect(state.freeCount).toBe(2);
  });

  it('renders focused Free Counter dashboard and deduplicates pointerdown + trailing click cleanly', async () => {
    registerTranslations(tasbihI18n);
    globalThis.document = createMiniDocument();
    const container = createMiniDomNode(1, 'div');

    render(h(TasbihDashboardView, null), container as unknown as Element);
    const freeEl = findMiniNodeById(container, 'free-counter');
    const mainBtn = findMiniNodeById(container, 'dashboard-main-btn');
    expect(freeEl?.childNodes[0]?.data).toBe('0');
    expect(findMiniNodeById(container, 'dashboard-mode-switcher')).toBeNull();
    expect(findMiniNodeById(container, 'stopwatch-display-area')).toBeNull();
    expect(findMiniNodeById(container, 'timer-display-area')).toBeNull();
    expect(findMiniNodeById(container, 'free-target-progress')).toBeNull();

    // Pointer press + release + trailing browser click counts exactly once
    mainBtn?.listeners.pointerdown?.call(mainBtn, {
      pointerType: 'touch',
      pointerId: 1,
      button: 0,
      currentTarget: mainBtn
    });
    mainBtn?.listeners.pointerup?.call(mainBtn, { pointerType: 'touch', pointerId: 1, currentTarget: mainBtn });
    mainBtn?.listeners.click?.call(mainBtn, { detail: 1, currentTarget: mainBtn });
    state.targetLimit = 33;
    await new Promise((r) => setTimeout(r, 0));
    expect(freeEl?.childNodes[0]?.data).toBe('1');
    const metaEl = findMiniNodeById(container, 'free-target-progress-meta');
    expect(metaEl?.childNodes[0]?.data).toBe('1 / 33');

    state.freeCount = 0;
    state.targetLimit = 0;
    await new Promise((r) => setTimeout(r, 0));
    expect(freeEl?.childNodes[0]?.data).toBe('0');
    expect(findMiniNodeById(container, 'free-target-progress')).toBeNull();
    render(null, container as unknown as Element);
  });
});
