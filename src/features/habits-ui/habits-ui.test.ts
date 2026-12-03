import { h, render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMiniDocument, createMiniDomNode, type MiniDomNode } from '../../../tests/unit/preact-dom-shim.js';

vi.mock('../../shared/storage.js', () => ({
  loadPersistedState: vi.fn(async () => null),
  savePersistedState: vi.fn(async () => {}),
  initCrossTabSync: vi.fn(),
  clearLegacyOnLoadError: vi.fn(),
  writeBootPrefs: vi.fn(),
  getRoutineCollapsed: vi.fn(() => false),
  setRoutineCollapsed: vi.fn()
}));

import { dispatch, emitEvent, registerCommand } from '../../app/command-bus.js';
import type { Habit } from '../../shared/state.schema.js';
import { state } from '../../shared/store.js';
import { featureManifest as habitsCoreManifest } from '../habits-core/habits-core.contract.js';
import { launchLinkedDzikir, moveHabit } from './habits-list.logic.js';
import { HabitsDashboardView } from './habits-list.ui.js';
import { openHabitModal } from './habits-modal.logic.js';
import { HabitModalView } from './habits-modal.ui.js';
import { toggleScheduleDaysView } from './habits-modal-presets.js';
import { HabitStatsView, updateStreakBadge } from './habits-progress.ui.js';
import { triggerDzikirNotification, triggerNotification, triggerTimerNotification } from './habits-reminders.js';
import { initFeature } from './habits-ui.feature.js';
import { habitForm, stackingToasts } from './habits-ui.store.js';
import { StackingToastsView, StreakBadgeView } from './habits-widgets.ui.js';

const makeHabit = (id: string, name: string, routineSection = 'anytime'): Habit => ({
  id,
  name,
  routineSection,
  scheduleType: 'daily',
  scheduleDays: [0, 1, 2, 3, 4, 5, 6],
  weeklyTarget: 3,
  intervalDays: 2,
  reminderEnabled: false,
  reminderTime: '08:00',
  isNumerical: false,
  targetValue: 1,
  targetUnit: 'kali',
  linkedDzikirId: null,
  archived: false,
  currentStreak: 0,
  bestStreak: 0,
  strengthScore: 0
});

function collectText(node: MiniDomNode): string {
  if (node.nodeType === 3) return node.data;
  return node.childNodes.map(collectText).join(' ');
}

describe('habits-ui feature', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    state.habits = [];
    state.habitRepetitions = {};
    state.activityLog = [];
    stackingToasts.value = [];
    const coreMod = await habitsCoreManifest.load();
    coreMod.initFeature();
    initFeature();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reorders habits cleanly via moveHabit within bounds', () => {
    state.habits = [makeHabit('h1', '1'), makeHabit('h2', '2'), makeHabit('h3', '3')];
    expect(moveHabit('h2', 'up')).toBe(true);
    expect(state.habits.map((h) => h.id)).toEqual(['h2', 'h1', 'h3']);
    expect(moveHabit('h2', 'up')).toBe(false);
    expect(moveHabit('h2', 'down')).toBe(true);
    expect(state.habits.map((h) => h.id)).toEqual(['h1', 'h2', 'h3']);
    expect(moveHabit('h3', 'down')).toBe(false);
  });

  it('toggles schedule days/weekly/interval containers by schedule type', () => {
    const els: Record<string, { style: { display: string } }> = {
      'habit-schedule-days-container': { style: { display: 'none' } },
      'habit-schedule-weekly-container': { style: { display: 'none' } },
      'habit-schedule-interval-container': { style: { display: 'none' } }
    };
    vi.stubGlobal('document', { getElementById: (id: string) => els[id] || null });
    toggleScheduleDaysView('specific');
    expect(habitForm.value.scheduleType).toBe('specific');
    expect(els['habit-schedule-days-container']?.style.display).toBe('flex');
    expect(els['habit-schedule-weekly-container']?.style.display).toBe('none');
    toggleScheduleDaysView('weekly');
    expect(els['habit-schedule-weekly-container']?.style.display).toBe('flex');
    toggleScheduleDaysView('interval');
    expect(els['habit-schedule-interval-container']?.style.display).toBe('flex');
  });

  it('updates streak badge via habitsCore capability and listens to completed-linked event', () => {
    const badge = { style: { display: 'none' } };
    const count = { textContent: '' };
    vi.stubGlobal('document', {
      getElementById: (id: string) => ({ 'streak-badge': badge, 'streak-count': count })[id] || null
    });
    const today = new Date().toLocaleDateString('en-CA');
    state.activityLog = [today];
    updateStreakBadge();
    expect(badge.style.display).toBe('flex');
    expect(count.textContent).toBe('1');

    emitEvent('habits:completed-linked', { names: ['Dhuha'] });
    expect(stackingToasts.value.length).toBe(1);
    expect(stackingToasts.value[0]?.habitName).toBe('Dhuha');
  });

  it('routes linked dzikir launch through command-bus', async () => {
    const playerSpy = vi.fn();
    registerCommand('dzikir:start-player', playerSpy);
    launchLinkedDzikir('guided-pagi');
    expect(playerSpy).toHaveBeenCalledWith({ type: 'pagi' });
    await dispatch('habits:update-streak');
  });

  it('renders HabitsDashboardView, HabitModalView, HabitStatsView, and widgets declaratively via Preact', () => {
    vi.stubGlobal('document', createMiniDocument());

    const today = new Date().toLocaleDateString('en-CA');
    state.activityLog = [today];
    state.habits = [makeHabit('h_test_1', 'Tilawah Pagi', 'pagi')];

    const dashHost = createMiniDomNode(1, 'DIV');
    render(h(HabitsDashboardView, null), dashHost as unknown as Element);
    const dashText = collectText(dashHost);
    expect(dashText).toContain('Tilawah Pagi');
    expect(dashText).toContain('+ Tambah Kebiasaan');
    expect(dashText).not.toContain('++');

    const streakHost = createMiniDomNode(1, 'DIV');
    render(h(StreakBadgeView, null), streakHost as unknown as Element);
    const streakText = collectText(streakHost);
    expect(streakText).toContain('1');
    expect(streakText).toContain('Hari');

    const toastHost = createMiniDomNode(1, 'DIV');
    emitEvent('habits:completed-linked', { names: ['Tilawah Pagi'] });
    render(h(StackingToastsView, null), toastHost as unknown as Element);
    expect(collectText(toastHost)).toContain('Tilawah Pagi');

    const statsHost = createMiniDomNode(1, 'DIV');
    render(h(HabitStatsView, null), statsHost as unknown as Element);
    expect(collectText(statsHost)).toContain('1');

    openHabitModal('new', null);
    const modalHost = createMiniDomNode(1, 'DIV');
    render(h(HabitModalView, null), modalHost as unknown as Element);
    expect(modalHost.childNodes.length).toBeGreaterThan(0);

    openHabitModal('edit', 'h_test_1');
    render(h(HabitModalView, null), modalHost as unknown as Element);
    expect(collectText(modalHost)).toContain('Edit Kebiasaan');
    for (const host of [dashHost, streakHost, toastHost, statsHost, modalHost])
      render(null, host as unknown as Element);
  });

  it('passes backgroundless notification icon and badge paths across SW and Notification fallback', async () => {
    const calls: Array<[string, NotificationOptions]> = [];
    const showNotification = vi.fn(async (title: string, opts: NotificationOptions) => calls.push([title, opts]));
    class MockNotification {
      static permission = 'granted';
      constructor(title: string, opts: NotificationOptions) {
        calls.push([title, opts]);
      }
    }
    vi.stubGlobal('window', { Notification: MockNotification });
    vi.stubGlobal('Notification', MockNotification);
    const navSpy = vi
      .spyOn(globalThis, 'navigator', 'get')
      .mockReturnValue({ serviceWorker: { ready: Promise.resolve({ showNotification }) } } as unknown as Navigator);
    try {
      triggerNotification(makeHabit('h_notif', 'Dzikir Pagi'));
      triggerDzikirNotification('pagi');
      triggerTimerNotification();
      await new Promise((r) => setTimeout(r, 0));
      navSpy.mockReturnValue({} as unknown as Navigator);
      triggerNotification(makeHabit('h_notif_2', 'Tilawah'));
    } finally {
      navSpy.mockRestore();
    }
    expect(calls).toHaveLength(4);
    for (const [, opts] of calls)
      expect([opts.icon, opts.badge]).toEqual(['./notification-icon.png', './notification-badge.png']);
  });
});
