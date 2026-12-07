import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { fireConfetti } from './habits-confetti.js';
import {
  activeHabitFilter,
  archivedExpanded,
  bumpHabitsRender,
  celebrateHeartbeat,
  collapsedVersion,
  stackingToasts
} from './habits-ui.store.js';
import { ensureHabitReps, getHabitsCore, type HabitItem } from './habits-ui.types.js';

let heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
let toastSeq = 0;

export function triggerCelebrationHeartbeat(): void {
  celebrateHeartbeat.value = true;
  if (heartbeatTimer !== null) clearTimeout(heartbeatTimer);
  heartbeatTimer = setTimeout(() => {
    celebrateHeartbeat.value = false;
    heartbeatTimer = null;
  }, 800);
}

export function showStackingCelebrationToast(habitName: string): void {
  const id = ++toastSeq;
  stackingToasts.value = [...stackingToasts.value, { id, habitName, fading: false }];
  ports.media.vibrate([100, 50, 100]);
  setTimeout(() => {
    stackingToasts.value = stackingToasts.value.map((item) => (item.id === id ? { ...item, fading: true } : item));
    setTimeout(() => {
      stackingToasts.value = stackingToasts.value.filter((item) => item.id !== id);
    }, 350);
  }, 4000);
}

export function toggleHabitDay(habitId: string, dateStr: string, onAfter?: () => void): void {
  const core = getHabitsCore();
  if (!core) return;
  const reps = ensureHabitReps(habitId);
  const habit = state.habits.find((h) => h.id === habitId) as HabitItem | undefined;
  if (!habit) return;

  ports.media.vibrate(15);
  const entry = reps[dateStr];
  if (!entry) {
    const keys = Object.keys(reps);
    if (keys.length >= 365) {
      keys.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      const oldest = keys[0];
      if (oldest) delete reps[oldest];
      habit.historicalCount = (habit.historicalCount || 0) + 1;
    }
    reps[dateStr] = { value: habit.isNumerical ? habit.targetValue || 100 : 1, note: '' };
    ports.media.playTapSound();
    if (dateStr === core.getLocalDateString()) {
      triggerCelebrationHeartbeat();
      fireConfetti(80);
    }
  } else if (!entry.skipped) {
    reps[dateStr] = { value: 0, skipped: true, note: entry.note || '' };
    ports.media.playTapSound();
  } else {
    delete reps[dateStr];
  }

  state.habitRepetitions[habitId] = reps;
  core.updateHabitMetricsCache(habit);
  saveState();
  bumpHabitsRender();
  if (typeof onAfter === 'function') onAfter();
}

export function restoreHabit(habitId: string, onAfter?: () => void): void {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return;
  habit.archived = false;
  saveState();
  bumpHabitsRender();
  if (typeof onAfter === 'function') onAfter();
  ports.media.vibrate(15);
}

export function permanentDeleteHabit(habitId: string, onAfter?: () => void): void {
  const habitToDelete = state.habits.find((h) => h.id === habitId);
  if (!habitToDelete) return;
  const index = state.habits.indexOf(habitToDelete);
  const repsBackup = state.habitRepetitions[habitId] ? structuredClone(state.habitRepetitions[habitId]) : null;

  state.habits.splice(index, 1);
  delete state.habitRepetitions[habitId];
  saveState();
  bumpHabitsRender();
  if (typeof onAfter === 'function') onAfter();

  void ports.notify.toast(t('modal_habit_deleted') || 'Habit dihapus', t('btn_undo') || 'Undo', () => {
    state.habits.splice(index, 0, habitToDelete);
    if (repsBackup) state.habitRepetitions[habitId] = repsBackup;
    saveState();
    bumpHabitsRender();
    if (typeof onAfter === 'function') onAfter();
  });
}

export function toggleArchivedSection(): void {
  archivedExpanded.value = !archivedExpanded.value;
}

export function toggleRoutineSection(section: string, onAfter?: () => void): void {
  ports.storage.setRoutineCollapsed(section, !ports.storage.getRoutineCollapsed(section));
  collapsedVersion.value += 1;
  if (typeof onAfter === 'function') onAfter();
}

export function getHabitMoveTargets(habitId: string): { up?: string; down?: string; position: number; total: number } {
  const habits = state.habits as HabitItem[];
  const habit = habits.find((entry) => entry.id === habitId);
  const filter = activeHabitFilter.value;
  const section = habit?.routineSection || 'anytime';
  const peers = habits.filter(
    (entry) =>
      !entry.archived && (entry.routineSection || 'anytime') === section && (!filter || entry.tags?.includes(filter))
  );
  const index = peers.findIndex((entry) => entry.id === habitId);
  return {
    up: peers[index - 1]?.id,
    down: index >= 0 ? peers[index + 1]?.id : undefined,
    position: index + 1,
    total: peers.length
  };
}

export function moveHabit(habitId: string, direction: 'up' | 'down'): boolean {
  const targetId = getHabitMoveTargets(habitId)[direction];
  if (!targetId) return false;
  const habits = [...state.habits];
  const index = habits.findIndex((entry) => entry.id === habitId);
  const targetIndex = habits.findIndex((entry) => entry.id === targetId);
  const habit = habits[index];
  const target = habits[targetIndex];
  if (!habit || !target) return false;

  habits[index] = target;
  habits[targetIndex] = habit;
  state.habits = habits;
  saveState();
  bumpHabitsRender();
  return true;
}

export function launchLinkedDzikir(linkedId: string | null | undefined): void {
  if (!linkedId) return;
  if (linkedId.startsWith('guided-')) {
    dispatch('dzikir:start-player', { type: linkedId.replace('guided-', '') }).catch(() => {});
  } else if (linkedId.startsWith('custom-')) {
    dispatch('dzikir:start-player', { type: 'custom', id: linkedId.replace('custom-', '') }).catch(() => {});
  } else if (linkedId.startsWith('library-')) {
    dispatch('dzikir:start-player', { type: 'library', id: linkedId.replace('library-', '') }).catch(() => {});
  }
}
