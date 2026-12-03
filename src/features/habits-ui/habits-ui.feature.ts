import { h } from 'preact';
import { onEvent, registerCommand } from '../../app/command-bus.js';
import { registerSlot } from '../../app/slots.js';
import { applyTranslations, registerTranslations } from '../../shared/i18n.js';
import {
  closeHabitDetailModal,
  getCalendarHabitId,
  navigateCalendarMonth,
  openHabitDetailModal,
  refreshHabitDetailModal
} from './habits-detail.logic.js';
import { showStackingCelebrationToast } from './habits-list.logic.js';
import { HabitsDashboardView, renderHabits } from './habits-list.ui.js';
import {
  closeHabitLogModal,
  openHabitLogModal,
  saveHabitLogFromModal,
  skipHabitLogFromModal
} from './habits-log-modal.logic.js';
import habitsModalI18n from './habits-modal.i18n.json';
import {
  archiveHabitFromModal,
  closeHabitModal,
  deleteHabitFromModal,
  openHabitModal,
  saveHabitFromModal
} from './habits-modal.logic.js';
import { toggleHabitNumericalFields, toggleScheduleDaysView, updateWeeklyTargetLabel } from './habits-modal-presets.js';
import { HabitsModalsRoot } from './habits-modals.ui.js';
import { HabitStatsView, renderStats, updateStreakBadge } from './habits-progress.ui.js';
import { initRemindersTimer, requestNotificationPermission, triggerTimerNotification } from './habits-reminders.js';
import habitsUiI18n from './habits-ui.i18n.json';
import { StackingToastsView, StreakBadgeView } from './habits-widgets.ui.js';

let initialized = false;
let mounted = false;

function mountHabitsViews(): void {
  if (mounted) return;
  mounted = true;
  registerSlot('dashboard-habit', () => h(HabitsDashboardView, null), 10);
  registerSlot('streak-badge', () => h(StreakBadgeView, null), 10);
  registerSlot('stacking-toasts', () => h(StackingToastsView, null), 10);
  registerSlot('stats-view', () => h(HabitStatsView, null), 10);
  registerSlot('modal', () => h(HabitsModalsRoot, null), 20);
}

export function initFeature(): void {
  if (initialized) return;
  initialized = true;
  registerTranslations(habitsUiI18n);
  registerTranslations(habitsModalI18n);
  applyTranslations();
  mountHabitsViews();

  registerCommand('habits:render', () => {
    mountHabitsViews();
    renderHabits();
  });
  registerCommand('habits:render-stats', () => {
    mountHabitsViews();
    renderStats();
  });
  registerCommand('habits:update-streak', () => {
    mountHabitsViews();
    updateStreakBadge();
  });
  registerCommand('habits:open-modal', (raw) => {
    const p = raw as { mode?: 'new' | 'edit'; arg?: 'new' | 'edit'; habitId?: string | null } | undefined;
    mountHabitsViews();
    openHabitModal(p?.mode ?? p?.arg ?? 'new', p?.habitId ?? null);
  });
  registerCommand('habits:close-modal', () => closeHabitModal(false));
  registerCommand('habits:save-modal', saveHabitFromModal);
  registerCommand('habits:delete-modal', deleteHabitFromModal);
  registerCommand('habits:archive-modal', archiveHabitFromModal);
  registerCommand('habits:toggle-schedule-days', (raw) => {
    const p = raw as { value?: string } | string | undefined;
    const val = typeof p === 'string' ? p : (p?.value ?? 'daily');
    toggleScheduleDaysView(val);
  });
  registerCommand('habits:toggle-numerical', (raw) => {
    const p = raw as { checked?: boolean } | boolean | undefined;
    const checked = typeof p === 'boolean' ? p : Boolean(p?.checked);
    toggleHabitNumericalFields(checked);
  });
  registerCommand('habits:update-weekly-label', (raw) => {
    const p = raw as { value?: string | number } | string | number | undefined;
    const val = typeof p === 'object' && p !== null ? (p.value ?? 3) : (p ?? 3);
    updateWeeklyTargetLabel(val);
  });
  registerCommand('habits:open-detail', (raw) => {
    const p = raw as { habitId?: string; arg?: string } | string | undefined;
    mountHabitsViews();
    const id = typeof p === 'string' ? p : (p?.habitId ?? p?.arg);
    openHabitDetailModal(id);
  });
  registerCommand('habits:close-detail', () => closeHabitDetailModal(false));
  registerCommand('habits:refresh-detail', () => {
    const id = getCalendarHabitId();
    if (id) refreshHabitDetailModal(id);
  });
  registerCommand('habits:calendar-prev', () => navigateCalendarMonth(-1));
  registerCommand('habits:calendar-next', () => navigateCalendarMonth(1));
  registerCommand('habits:open-log', (raw) => {
    const p = raw as { habitId?: string; dateStr?: string } | undefined;
    mountHabitsViews();
    openHabitLogModal(p?.habitId, p?.dateStr);
  });
  registerCommand('habits:close-log', () => closeHabitLogModal(false));
  registerCommand('habits:save-log', saveHabitLogFromModal);
  registerCommand('habits:skip-log', skipHabitLogFromModal);
  registerCommand('habits:notify-timer', triggerTimerNotification);
  registerCommand('habits:request-notif', (raw) => {
    const p = raw as { onGranted?: (() => void) | null; onDenied?: (() => void) | null } | undefined;
    requestNotificationPermission(p?.onGranted ?? null, p?.onDenied ?? null);
  });
  registerCommand('habits:init-reminders', initRemindersTimer);

  onEvent('app:booted', () => {
    renderHabits();
    initRemindersTimer();
  });
  onEvent('habits:completed-linked', (payload) => {
    const data = payload as { names?: string[] } | undefined;
    if (data && Array.isArray(data.names)) {
      for (const name of data.names) showStackingCelebrationToast(name);
    }
  });
}
