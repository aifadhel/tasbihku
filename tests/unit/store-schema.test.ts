import { effect } from '@preact/signals';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const storageMocks = vi.hoisted(() => ({
  loadPersistedState: vi.fn<[], Promise<unknown>>(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn(() => true),
  quarantineCorruptState: vi.fn(async () => {})
}));

vi.mock('../../src/shared/storage.js', () => storageMocks);

import { validateBackupPayload, validatePersistedState } from '../../src/shared/state.schema.js';
import { DEFAULT_STATE, loadState, saveState, state, stateSignals, updateState } from '../../src/shared/store.js';

describe('Valibot state schema, quarantine, and signal-backed store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMocks.loadPersistedState.mockResolvedValue(null);
    updateState({ ...DEFAULT_STATE });
  });

  it('validates valid v3 state and preserves unknown forward-compatible keys', () => {
    const res = validatePersistedState({
      freeCount: 33,
      language: 'en',
      habits: [],
      futurePluginKey: { v: 1 }
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.freeCount).toBe(33);
      expect(res.data.futurePluginKey).toEqual({ v: 1 });
    }
  });

  it('rejects structurally corrupt state and backup payloads', () => {
    expect(validatePersistedState('not-an-object').ok).toBe(false);
    expect(validatePersistedState({ freeCount: 'thirty-three' }).ok).toBe(false);
    expect(validatePersistedState({ habits: 'corrupt-array' }).ok).toBe(false);
    expect(validateBackupPayload(null).ok).toBe(false);
    expect(validateBackupPayload({ language: 'fr' }).ok).toBe(false);
  });

  it('migrates legacy state shapes, trims activityLog > 400, and strips legacy quote/timer/stopwatch keys on loadState', async () => {
    const bigLog = Array.from({ length: 420 }, (_, i) => `2025-01-${String((i % 28) + 1).padStart(2, '0')}`);
    storageMocks.loadPersistedState.mockResolvedValue({
      freeCount: 12,
      quoteCollapsed: true,
      dashboardMode: 'timer',
      stopwatch: { running: true, startTime: 1000, elapsedTime: 5000 },
      timer: { running: false, targetDuration: 300, remainingTime: 120 },
      guidedDataVersion: 2,
      guidedData: { pagi: [{ arabic: 'x' }] },
      activityLog: bigLog,
      habits: [{ id: 'h1', name: 'Tilawah', isNumerical: true, targetValue: 5 }],
      habitRepetitions: { h1: ['2026-06-01'] }
    });

    await loadState();

    expect(storageMocks.quarantineCorruptState).not.toHaveBeenCalled();
    expect(state.freeCount).toBe(12);
    expect(stateSignals.freeCount.value).toBe(12);
    const raw = state as unknown as Record<string, unknown>;
    expect(raw.quoteCollapsed).toBeUndefined();
    expect(raw.dashboardMode).toBeUndefined();
    expect(raw.stopwatch).toBeUndefined();
    expect(raw.timer).toBeUndefined();
    expect(state.guidedDataVersion).toBe(3);
    expect(state.guidedData.pagi).toBeUndefined();
    expect(state.activityLog).toHaveLength(400);
    expect(state.habits[0]?.scheduleType).toBe('daily');
    expect(state.habitRepetitions.h1?.['2026-06-01']).toEqual({ value: 5, note: '' });
  });

  it('migrates legacy flat themeProfile into modes.tasbih while preserving Habit Ocean default', async () => {
    storageMocks.loadPersistedState.mockResolvedValue({
      freeCount: 5,
      themeProfile: { preset: 'gold', tokens: { seedHue: 78 }, customCss: '.card { opacity: 0.98; }' }
    });

    await loadState();

    expect(state.themeProfile?.modes?.tasbih).toEqual({
      preset: 'gold',
      tokens: { seedHue: 78 },
      customCss: '.card { opacity: 0.98; }'
    });
    expect(state.themeProfile?.modes?.habit).toBeUndefined();
  });

  it('quarantines corrupt persisted payload and falls back safely to defaults', async () => {
    const corrupt = { freeCount: 'BAD_COUNT', habits: 'NOT_AN_ARRAY' };
    storageMocks.loadPersistedState.mockResolvedValue(corrupt);

    await loadState();

    expect(storageMocks.quarantineCorruptState).toHaveBeenCalledWith(corrupt);
    expect(state.freeCount).toBe(0);
    expect(stateSignals.freeCount.value).toBe(0);
    expect(Array.isArray(state.habits)).toBe(true);
  });

  it('keeps state accessors and leaf signals synchronized on mutations and updateState()', () => {
    state.freeCount = 7;
    expect(stateSignals.freeCount.value).toBe(7);

    updateState({ freeCount: 33, userName: 'Ahmad', oledMode: true });
    expect(state.freeCount).toBe(33);
    expect(stateSignals.freeCount.value).toBe(33);
    expect(stateSignals.userName.value).toBe('Ahmad');
    expect(stateSignals.oledMode.value).toBe(true);
    expect(stateSignals.lastOpenedDate).toBeDefined();
    expect(stateSignals.themeProfile).toBeDefined();
  });

  it('notifies @preact/signals effect subscribers when collection mutations flush via saveState()', () => {
    const observedLogs: number[] = [];
    const observedReps: number[] = [];
    const disposeLog = effect(() => {
      observedLogs.push(stateSignals.activityLog.value.length);
    });
    const disposeReps = effect(() => {
      observedReps.push(Object.keys(stateSignals.habitRepetitions.value).length);
    });

    state.activityLog.push('2026-06-02');
    state.habitRepetitions.h1 = { '2026-06-02': { value: 1, note: '' } };
    saveState();

    disposeLog();
    disposeReps();

    expect(observedLogs).toEqual([0, 1]);
    expect(observedReps).toEqual([0, 1]);
  });
});
