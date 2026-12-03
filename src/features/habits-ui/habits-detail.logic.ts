import { registerModalClose, registerModalOpen, swapModal } from '../../app/slots.js';
import { state } from '../../shared/store.js';
import { calendarMonth, calendarYear, habitDetailId, habitDetailRefreshTick } from './habits-ui.store.js';

export function getCalendarHabitId(): string | null {
  return habitDetailId.value;
}

export function openHabitDetailModal(habitId: string | undefined): void {
  if (!habitId) return;
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return;
  const now = new Date();
  calendarYear.value = now.getFullYear();
  calendarMonth.value = now.getMonth();
  habitDetailId.value = habitId;
  habitDetailRefreshTick.value += 1;
  registerModalOpen('habit-detail-modal', closeHabitDetailModal);
}

export function closeHabitDetailModal(fromPopstate = false, opts: { swap?: boolean } = {}): void {
  habitDetailId.value = null;
  if (opts.swap) swapModal('habit-detail-modal');
  else registerModalClose('habit-detail-modal', fromPopstate);
}

export function refreshHabitDetailModal(habitId?: string): void {
  if (habitId && habitDetailId.value !== habitId) return;
  habitDetailRefreshTick.value += 1;
}

export function navigateCalendarMonth(dir: number): void {
  let nextMonth = calendarMonth.value + dir;
  let nextYear = calendarYear.value;
  if (nextMonth < 0) {
    nextMonth = 11;
    nextYear -= 1;
  } else if (nextMonth > 11) {
    nextMonth = 0;
    nextYear += 1;
  }
  calendarMonth.value = nextMonth;
  calendarYear.value = nextYear;
}
