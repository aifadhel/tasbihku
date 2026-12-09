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
import { registerCommand } from '../../app/command-bus.js';
import { registerTranslations } from '../../shared/i18n.js';
import { DEFAULT_STATE, state } from '../../shared/store.js';
import { dzikirPagi, dzikirPetang, getLocalizedText, wiridReadings } from './dzikir-guided.data.js';
import guidedI18n from './dzikir-guided.i18n.json';
import {
  cancelPlayerAutoSkip,
  getPlayerSourcePage,
  incrementPlayer,
  playerUndo,
  startPlayer
} from './dzikir-guided.logic.js';
import { playerCurrentPage, playerProgressPct, playerUndoDisabled } from './dzikir-guided.store.js';
import { DzikirPlayerView } from './dzikir-guided.ui.js';

interface ReadingSample {
  arabic: string;
  latin: string;
  target: number;
  translation: { id: string; en: string };
  reference: { id: string; en: string };
}

function assertReadingSchema(list: ReadingSample[], label: string): void {
  list.forEach((item, idx) => {
    expect(typeof item.arabic, `${label}[${idx}].arabic`).toBe('string');
    expect(item.arabic.trim().length).toBeGreaterThan(0);
    expect(typeof item.latin).toBe('string');
    expect(item.latin.trim().length).toBeGreaterThan(0);
    expect(typeof item.target).toBe('number');
    expect(item.target).toBeGreaterThan(0);
    expect(item.translation.id.trim().length).toBeGreaterThan(0);
    expect(item.translation.en.trim().length).toBeGreaterThan(0);
    expect(item.reference.id.trim().length).toBeGreaterThan(0);
    expect(item.reference.en.trim().length).toBeGreaterThan(0);
  });
}

describe('dzikir-guided feature', () => {
  const originalDocument = globalThis.document;

  beforeEach(() => {
    vi.clearAllMocks();
    state.guidedData = {};
    state.language = 'id';
    state.playerType = null;
    state.playerId = null;
    state.playerIndex = 0;
    state.playerCount = 0;
  });

  afterEach(() => {
    globalThis.document = originalDocument;
  });

  it('validates authentic dzikirPagi, dzikirPetang, and wiridReadings datasets', () => {
    expect(dzikirPagi.length).toBeGreaterThanOrEqual(15);
    expect(dzikirPetang.length).toBeGreaterThanOrEqual(14);
    expect(wiridReadings.length).toBeGreaterThanOrEqual(14);
    assertReadingSchema(dzikirPagi as ReadingSample[], 'dzikirPagi');
    assertReadingSchema(dzikirPetang as ReadingSample[], 'dzikirPetang');
    assertReadingSchema(wiridReadings as ReadingSample[], 'wiridReadings');
    expect(DEFAULT_STATE.guidedDataVersion).toBe(3);
  });

  it('preserves full Ayat Kursi, 3 Quls, and canonical sunnah narrations', () => {
    const wiridKursi = wiridReadings.find((i) => i.arabic.includes('الْحَيُّ الْقَيُّومُ'));
    for (const k of [dzikirPagi[0], dzikirPetang[0], wiridKursi]) {
      expect(k).toBeDefined();
      if (!k) continue;
      expect(k.arabic).not.toContain('...');
      expect(k.arabic).toContain('وَسِعَ كُرْسِيُّهُ');
      expect(k.arabic).toContain('وَلَا يَئُودُهُ حِفْظُهُمَا');
      expect(k.target).toBe(1);
    }
    expect(dzikirPagi.find((i) => i.arabic.includes('عَدَدَ خَلْقِهِ'))?.target).toBe(3);
    expect(dzikirPetang.find((i) => i.arabic.includes('أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ'))?.target).toBe(3);
    expect(wiridReadings.find((i) => i.arabic.includes('لَا مَانِعَ لِمَا أَعْطَيْتَ'))?.target).toBe(1);
    expect(wiridReadings.find((i) => i.arabic.includes('لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ'))?.target).toBe(1);
    expect(wiridReadings.find((i) => i.arabic.includes('أَعِنِّي عَلَى ذِكْرِكَ'))?.target).toBe(1);
    expect(wiridReadings.find((i) => i.arabic.includes('عِلْمًا نَافِعًا'))?.target).toBe(1);
  });

  it('resolves localized text cleanly and blocks [object Object]', () => {
    expect(getLocalizedText({ id: 'Halo', en: 'Hello' }, 'id')).toBe('Halo');
    expect(getLocalizedText({ id: 'Halo', en: 'Hello' }, 'en')).toBe('Hello');
    expect(getLocalizedText('Plain')).toBe('Plain');
    expect(getLocalizedText('[object Object]')).toBe('');
    expect(getLocalizedText(null)).toBe('');
  });

  it('records source page, updates reactive signals, counts rapid taps 1:1 up to target, and supports undo', async () => {
    const showPageSpy = vi.fn();
    registerCommand('settings:show-page', showPageSpy);
    globalThis.document = {
      querySelector: vi.fn((sel: string) => (sel === '.page.active' ? { id: 'page-menu' } : null)),
      getElementById: vi.fn(() => null)
    } as unknown as Document;

    startPlayer('pagi');
    expect(getPlayerSourcePage()).toBe('page-menu');
    expect(playerCurrentPage.value?.target).toBe(1);
    expect(playerUndoDisabled.value).toBe(true);
    expect(playerProgressPct.value).toBe(0);
    await Promise.resolve();
    expect(showPageSpy).toHaveBeenCalledWith({ arg: 'page-player' });

    // Move to a 3x target page (Al-Ikhlas) to test rapid 1:1 increments, cap at target, and undo
    state.playerIndex = 1;
    state.playerCount = 0;
    expect(incrementPlayer()).toBe(true);
    expect(state.playerCount).toBe(1);
    expect(playerUndoDisabled.value).toBe(false);
    expect(playerProgressPct.value).toBeGreaterThan(30);
    expect(incrementPlayer()).toBe(true);
    expect(state.playerCount).toBe(2);
    expect(incrementPlayer()).toBe(true);
    expect(state.playerCount).toBe(3);
    expect(incrementPlayer()).toBe(true);
    expect(state.playerCount).toBe(3);

    playerUndo();
    expect(state.playerCount).toBe(2);
  });

  it('renders DzikirPlayerView with precision pointerdown + click deduplication and live counter', async () => {
    registerTranslations(guidedI18n);
    globalThis.document = createMiniDocument();
    const container = createMiniDomNode(1, 'div');
    state.playerType = 'pagi';
    state.playerIndex = 1;
    state.playerCount = 0;

    render(h(DzikirPlayerView, null), container as unknown as Element);
    const counterEl = findMiniNodeById(container, 'player-counter');
    const mainBtn = findMiniNodeById(container, 'player-main-btn');
    expect(counterEl?.childNodes[0]?.data).toBe('0');

    mainBtn?.listeners.pointerdown?.call(mainBtn, {
      pointerType: 'touch',
      pointerId: 1,
      button: 0,
      currentTarget: mainBtn
    });
    mainBtn?.listeners.pointerup?.call(mainBtn, { pointerType: 'touch', pointerId: 1, currentTarget: mainBtn });
    mainBtn?.listeners.click?.call(mainBtn, { detail: 1, currentTarget: mainBtn });
    await new Promise((r) => setTimeout(r, 0));
    expect(counterEl?.childNodes[0]?.data).toBe('1');

    startPlayer('pagi');
    await new Promise((r) => setTimeout(r, 0));
    expect(counterEl?.childNodes[0]?.data).toBe('0');
    render(null, container as unknown as Element);
  });

  it('cancels pending auto-skip timer on playerUndo and cancelPlayerAutoSkip', () => {
    vi.useFakeTimers();
    startPlayer('pagi');
    state.playerIndex = 0;
    state.playerCount = 0;
    expect(incrementPlayer()).toBe(true);
    expect(state.playerCount).toBe(1);
    playerUndo();
    expect(state.playerCount).toBe(0);
    vi.advanceTimersByTime(1500);
    expect(state.playerIndex).toBe(0);

    expect(incrementPlayer()).toBe(true);
    cancelPlayerAutoSkip();
    vi.advanceTimersByTime(1500);
    expect(state.playerIndex).toBe(0);
    vi.useRealTimers();
  });
});
