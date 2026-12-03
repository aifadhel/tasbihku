import { dispatch } from '../../app/command-bus.js';
import { registerModalClose, registerModalOpen } from '../../app/slots.js';
import { saveState, state } from '../../shared/store.js';
import { fireConfetti } from './habits-confetti.js';
import { triggerCelebrationHeartbeat } from './habits-list.logic.js';
import { bumpHabitsRender, habitLogState } from './habits-ui.store.js';
import { ensureHabitReps, getHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';

function pruneRepetitions(reps: Record<string, unknown>, habit: HabitItem): void {
  const keys = Object.keys(reps);
  if (keys.length >= 365) {
    keys.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    const oldest = keys[0];
    if (oldest) delete reps[oldest];
    habit.historicalCount = (habit.historicalCount || 0) + 1;
  }
}

export function openHabitLogModal(habitId: string | undefined, dateStr: string | undefined): void {
  if (!habitId || !dateStr) return;
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return;
  const entry = getHabitReps(habitId)[dateStr] ?? { value: 0, note: '' };
  habitLogState.value = {
    open: true,
    habitId,
    dateStr,
    value: entry.value || 0,
    note: entry.note || ''
  };
  registerModalOpen('habit-log-modal', closeHabitLogModal);
}

export function closeHabitLogModal(fromPopstate = false): void {
  habitLogState.value = {
    open: false,
    habitId: null,
    dateStr: null,
    value: 0,
    note: ''
  };
  registerModalClose('habit-log-modal', fromPopstate);
  dispatch('habits:refresh-detail').catch(() => {});
}

export function saveHabitLogFromModal(): void {
  const core = getHabitsCore();
  const { habitId, dateStr, value, note } = habitLogState.value;
  if (!habitId || !dateStr || !core) return;
  const habit = state.habits.find((h) => h.id === habitId) as HabitItem | undefined;
  if (!habit) return;

  const noteVal = note.trim();
  const wasCompleted = core.isHabitCompletedOn(habit.id, dateStr);
  const reps = ensureHabitReps(habitId);
  reps[dateStr] =
    !habit.isNumerical && noteVal === ''
      ? { value: 1, note: '' }
      : { value: habit.isNumerical ? value : 1, note: noteVal };

  const isCompletedNow = core.getHabitCompletionStatus(habit, reps[dateStr]).completed;
  if (!wasCompleted && isCompletedNow && dateStr === core.getLocalDateString()) {
    triggerCelebrationHeartbeat();
    fireConfetti(80);
  }
  pruneRepetitions(reps, habit);
  state.habitRepetitions[habitId] = reps;
  core.updateHabitMetricsCache(habit);
  saveState();
  bumpHabitsRender();
  closeHabitLogModal();
}

export function skipHabitLogFromModal(): void {
  const core = getHabitsCore();
  const { habitId, dateStr } = habitLogState.value;
  if (!habitId || !dateStr || !core) return;
  const habit = state.habits.find((h) => h.id === habitId) as HabitItem | undefined;
  if (!habit) return;

  const reps = ensureHabitReps(habitId);
  reps[dateStr] = { value: 0, note: '', skipped: true };
  pruneRepetitions(reps, habit);
  state.habitRepetitions[habitId] = reps;
  core.updateHabitMetricsCache(habit);
  saveState();
  bumpHabitsRender();
  closeHabitLogModal();
}
