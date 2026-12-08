import { dispatch } from '../../app/command-bus.js';
import { ports } from '../../app/ports.js';
import { registerModalClose, registerModalOpen, swapModal } from '../../app/slots.js';
import { t } from '../../shared/i18n.js';
import { saveState, state } from '../../shared/store.js';
import { closeHabitDetailModal } from './habits-detail.logic.js';
import { requestNotificationPermissionAndRegister } from './habits-reminders.js';
import {
  bumpHabitsRender,
  createDefaultHabitForm,
  habitEditingId,
  habitForm,
  habitModalMode,
  habitModalOpen
} from './habits-ui.store.js';
import {
  getHabitsCore,
  type HabitItem,
  type HabitScheduleType,
  type RoutineSectionKey,
  safeHabitColor
} from './habits-ui.types.js';

function showValidationModal(titleKey: string, msgKey: string): void {
  dispatch('ui:show-modal', { title: t(titleKey), message: t(msgKey), isAlert: true }).catch(() => {});
}

export function openHabitModal(mode: 'new' | 'edit' = 'new', habitId: string | null = null): void {
  const core = getHabitsCore();
  const todayStr = core ? core.getLocalDateString() : new Date().toISOString().slice(0, 10);
  habitModalMode.value = mode;
  habitEditingId.value = habitId;

  const habit = mode === 'edit' ? (state.habits.find((h) => h.id === habitId) as HabitItem | undefined) : undefined;
  if (mode === 'edit' && habit) {
    habitForm.value = {
      name: habit.name || '',
      description: habit.description || '',
      tagsText: Array.isArray(habit.tags) ? habit.tags.join(', ') : '',
      routineSection: (habit.routineSection || 'anytime') as RoutineSectionKey,
      linkedDzikirId: habit.linkedDzikirId || '',
      isNumerical: Boolean(habit.isNumerical),
      targetValue: habit.targetValue || 100,
      targetUnit: habit.targetUnit || 'kali',
      scheduleType: (habit.scheduleType || 'daily') as HabitScheduleType,
      scheduleDays: Array.isArray(habit.scheduleDays) ? [...habit.scheduleDays] : [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: habit.weeklyTarget || 3,
      intervalDays: habit.intervalDays || 2,
      anchorDate: habit.anchorDate || todayStr,
      reminderEnabled: Boolean(habit.reminderEnabled),
      reminderTime: habit.reminderTime || '08:00',
      color: safeHabitColor(habit.color)
    };
  } else {
    habitForm.value = createDefaultHabitForm(todayStr);
  }

  habitModalOpen.value = true;
  registerModalOpen('habit-modal', closeHabitModal);
}

export function closeHabitModal(fromPopstate = false, opts: { swap?: boolean } = {}): void {
  habitModalOpen.value = false;
  if (opts.swap) swapModal('habit-modal');
  else registerModalClose('habit-modal', fromPopstate);
}

export function saveHabitFromModal(): void {
  const core = getHabitsCore();
  if (!core) return;
  const f = habitForm.value;
  const nameVal = f.name.trim();
  if (!nameVal) {
    showValidationModal('modal_invalid_input_title', 'modal_habit_empty_name');
    return;
  }

  const tagsVal = f.tagsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const schedDays = f.scheduleType === 'specific' ? [...f.scheduleDays] : [0, 1, 2, 3, 4, 5, 6];
  if (f.scheduleType === 'specific' && schedDays.length === 0) {
    showValidationModal('modal_habit_invalid_schedule_title', 'modal_habit_invalid_schedule_msg');
    return;
  }
  if (f.scheduleType === 'interval' && f.intervalDays < 2) {
    showValidationModal('modal_invalid_input_title', 'modal_habit_invalid_interval_msg');
    return;
  }

  const fields = {
    name: nameVal,
    description: f.description.trim(),
    color: safeHabitColor(f.color),
    scheduleType: f.scheduleType,
    scheduleDays: schedDays,
    weeklyTarget: f.scheduleType === 'weekly' ? f.weeklyTarget : 3,
    intervalDays: f.scheduleType === 'interval' ? f.intervalDays : 2,
    anchorDate: f.anchorDate || core.getLocalDateString(),
    reminderEnabled: f.reminderEnabled,
    reminderTime: f.reminderTime || '08:00',
    isNumerical: f.isNumerical,
    targetValue: f.targetValue || 100,
    targetUnit: f.targetUnit.trim() || 'kali',
    tags: tagsVal,
    routineSection: f.routineSection || 'anytime',
    linkedDzikirId: f.linkedDzikirId || null
  };

  if (habitEditingId.value === null) {
    const newHabit: HabitItem = {
      id: `h_${Date.now()}`,
      ...fields,
      currentStreak: 0,
      bestStreak: 0,
      strengthScore: 0,
      createdAt: Date.now(),
      archived: false,
      historicalCount: 0
    };
    state.habits.push(newHabit);
    core.updateHabitMetricsCache(newHabit);
  } else {
    const habit = state.habits.find((h) => h.id === habitEditingId.value) as HabitItem | undefined;
    if (habit) {
      Object.assign(habit, fields);
      core.updateHabitMetricsCache(habit);
    }
  }

  saveState();
  bumpHabitsRender();
  closeHabitModal();
  if (f.reminderEnabled) requestNotificationPermissionAndRegister();
}

export function deleteHabitFromModal(): void {
  const targetId = habitEditingId.value;
  if (targetId === null) return;
  closeHabitModal();
  const habitToDelete = state.habits.find((h) => h.id === targetId);
  if (!habitToDelete) return;
  const index = state.habits.indexOf(habitToDelete);
  const repsBackup = state.habitRepetitions[targetId] ? structuredClone(state.habitRepetitions[targetId]) : null;

  state.habits.splice(index, 1);
  delete state.habitRepetitions[targetId];
  saveState();
  bumpHabitsRender();
  closeHabitDetailModal();

  void ports.notify.toast(t('modal_habit_deleted') || 'Habit dihapus', t('btn_undo') || 'Undo', () => {
    state.habits.splice(index, 0, habitToDelete);
    if (repsBackup) state.habitRepetitions[targetId] = repsBackup;
    saveState();
    bumpHabitsRender();
  });
}

export function archiveHabitFromModal(): void {
  const targetId = habitEditingId.value;
  if (targetId === null) return;
  closeHabitModal(false, { swap: true });
  dispatch('ui:show-modal', {
    title: t('modal_habit_archive_title'),
    message: t('modal_habit_archive_msg'),
    onYes: () => {
      const habit = state.habits.find((h) => h.id === targetId);
      if (habit) {
        habit.archived = true;
        saveState();
        bumpHabitsRender();
        closeHabitDetailModal();
      }
    },
    onNo: () => openHabitModal('edit', targetId)
  }).catch(() => {});
}
